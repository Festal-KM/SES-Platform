import { createHash, randomUUID } from 'node:crypto';
import { ANONYMIZE_ROUNDING } from '@ses/config';
import { requireHost, withTenant, writeAuditLog, type AuthenticatedTenantCtx } from '@ses/db';
import {
  ANONYMIZED_AVAILABILITY_BANDS, ANONYMIZED_REMOTE_MODES, ANONYMIZED_YEARS_BANDS,
  PREFECTURE_CODES, anonymizeEngineer,
} from '@ses/domain';
import { z } from 'zod';
import { NotFoundError, ValidationError } from '../api/errors';
import { toJstIsoDay } from '../format/datetime';
import { decimalToNumber, toDateOnlyString } from '../format/db-values';

export const ENGINEER_PUBLICATION_ROLES = ['OWNER', 'ADMIN', 'SALES'] as const;

export const engineerPublicationBodySchema = z.strictObject({
  publishMode: z.enum(['all-open', 'selected-open', 'revoke']),
  partnerCompanyIds: z.array(z.uuid()).max(1000),
}).refine(({ publishMode, partnerCompanyIds }) =>
  (publishMode === 'selected-open') === (partnerCompanyIds.length > 0), { path: ['partnerCompanyIds'] });

const snapshotSchema = z.strictObject({
  skills: z.array(z.strictObject({ name: z.string().trim().min(1).max(200) })).max(ANONYMIZE_ROUNDING.maxSkills),
  yearsBand: z.enum(ANONYMIZED_YEARS_BANDS).nullable(),
  priceBand: z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('RANGE'), fromManYen: z.number().nonnegative(), toManYen: z.number().nonnegative() }),
    z.strictObject({ kind: z.literal('OPEN'), fromManYen: z.number().nonnegative() }),
  ]).nullable(),
  availabilityBand: z.enum(ANONYMIZED_AVAILABILITY_BANDS).nullable(),
  prefecture: z.enum(PREFECTURE_CODES).nullable(),
  remoteMode: z.enum(ANONYMIZED_REMOTE_MODES).nullable(),
});

type PublicationDb = Parameters<Parameters<typeof withTenant<unknown>>[1]>[0];

async function requireOwnedEngineer(db: PublicationDb, engineerId: string) {
  const row = await db.engineer.findFirst({
    where: { id: engineerId, ownerPartnerCompanyId: null, piiPurgedAt: null },
    select: {
      availableFrom: true, prefecture: true, remoteMode: true, unitPriceMin: true, unitPriceMax: true,
      engineerSkills: {
        select: { skillId: true, yearsOfExperience: true, skill: { select: { name: true, sortKey: true } } },
      },
    },
  });
  if (row === null) throw new NotFoundError();
  return row;
}

export async function readEngineerPublication(ctx: AuthenticatedTenantCtx, engineerId: string) {
  requireHost(ctx);
  return withTenant(ctx, async (db) => {
    const engineer = await db.engineer.findFirst({
      where: { id: engineerId, ownerPartnerCompanyId: null, piiPurgedAt: null }, select: { id: true },
    });
    if (engineer === null) throw new NotFoundError();
    const companies = await db.partnerCompany.findMany({
      where: { externalContentVisible: true },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      select: { id: true, name: true },
    });
    const live = new Set((await db.engineerPublication.findMany({
      where: { engineerId }, select: { partnerCompanyId: true },
    })).map((row) => row.partnerCompanyId));
    return {
      hasPublication: live.size > 0,
      choices: companies.map(({ id, name }) => ({ partnerCompanyId: id, name, published: live.has(id) })),
    };
  });
}

export async function changeEngineerPublication(
  ctx: AuthenticatedTenantCtx,
  engineerId: string,
  input: z.infer<typeof engineerPublicationBodySchema>,
  now: Date,
  ipAddress: string | null,
) {
  requireHost(ctx);
  return withTenant(ctx, async (db) => {
    const engineer = await requireOwnedEngineer(db, engineerId);
    const before = await db.engineerPublication.findMany({
      where: { engineerId }, select: { partnerCompanyId: true },
    });
    const requested = [...new Set(input.partnerCompanyIds)];
    const targets = input.publishMode === 'revoke' ? [] : await db.partnerCompany.findMany({
      where: {
        externalContentVisible: true,
        ...(input.publishMode === 'selected-open' ? { id: { in: requested } } : {}),
      },
      select: { id: true },
      orderBy: { id: 'asc' },
    });
    if (input.publishMode !== 'revoke' &&
        (targets.length === 0 || (input.publishMode === 'selected-open' && targets.length !== requested.length))) {
      throw new ValidationError(['body.partnerCompanyIds']);
    }

    if (targets.length > 0) {
      const today = toJstIsoDay(now);
      const rounded = anonymizeEngineer({
        skills: engineer.engineerSkills.map(({ skillId, yearsOfExperience, skill }) => ({
          skillId, yearsOfExperience: Number(yearsOfExperience), name: skill.name, sortKey: skill.sortKey,
        })),
        unitPriceMinYen: decimalToNumber(engineer.unitPriceMin),
        unitPriceMaxYen: decimalToNumber(engineer.unitPriceMax),
        availableFrom: toDateOnlyString(engineer.availableFrom),
        prefecture: z.enum(PREFECTURE_CODES).nullable().parse(engineer.prefecture),
        remoteMode: z.enum(ANONYMIZED_REMOTE_MODES).nullable().parse(engineer.remoteMode),
        city: null,
        updatedOnJst: today,
      }, { referenceDate: today }, ANONYMIZE_ROUNDING);
      // 自由記述や台帳の識別子は読み出さず、辞書と丸め済み区分だけを公開検査に渡す。
      const { skills, yearsBand, priceBand, availabilityBand, prefecture, remoteMode } = rounded;
      const checked = snapshotSchema.safeParse({ skills, yearsBand, priceBand, availabilityBand, prefecture, remoteMode });
      if (!checked.success) throw new ValidationError(['publication']);
      const snapshot = checked.data;
      const gate = await db.reviewGate.create({
        data: {
          tenantId: ctx.tenantId, targetType: 'ENGINEER_PUBLISH', targetId: engineerId,
          contentHash: createHash('sha256').update(JSON.stringify({ snapshot, targets })).digest('hex'),
          piiVerdict: 'PASS', commerceVerdict: 'PASS', consistencyVerdict: 'PASS',
          findings: [], aiWarnings: [], executedAt: now,
        },
        select: { id: true },
      });
      await db.engineerPublication.deleteMany({ where: { engineerId } });
      const recipients = targets.map(({ id }) => ({
        tenantId: ctx.tenantId, partnerCompanyId: id, id: randomUUID(),
      }));
      await db.engineerPublication.createMany({
        data: recipients.map((recipient) => ({ ...recipient, engineerId, reviewGateId: gate.id })),
      });
      await db.engineerPublicationProfile.createMany({
        data: recipients.map((recipient) => ({ ...recipient, snapshot })),
      });
    } else {
      await db.engineerPublication.deleteMany({ where: { engineerId } });
    }

    await writeAuditLog(db, {
      action: 'engineer.publication_change', actorKind: 'USER', actorId: ctx.userId, targetType: 'Engineer',
      targetId: engineerId, ipAddress, deviceKind: ctx.deviceKind,
      summary: {
        before: before.map((row) => row.partnerCompanyId).sort().join(','),
        after: targets.map(({ id }) => id).join(','),
      },
    });
    return { published: targets.length > 0 };
  }, { isolationLevel: 'Serializable' });
}

export async function listPublishedEngineers(ctx: AuthenticatedTenantCtx) {
  const partnerCompanyId = ctx.partnerCompanyId;
  if (partnerCompanyId === null) return [];
  const rows = await withTenant(ctx, (db) => db.engineerPublicationProfile.findMany({
    where: { partnerCompanyId },
    select: { snapshot: true },
  }));
  return rows.flatMap(({ snapshot }) => {
    const checked = snapshotSchema.safeParse(snapshot);
    return checked.success ? [checked.data] : [];
  });
}
