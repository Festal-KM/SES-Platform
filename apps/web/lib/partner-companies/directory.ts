import { freeWordFilter, withTenant, writeAuditLog, type AuthenticatedTenantCtx } from '@ses/db';
import { executionDenialMessageKey } from '../api/guards';
import type { z } from 'zod';
import type { partnerDetailPreferencesSchema } from './detail-preferences';

const companyFields = {
  id: true,
  name: true,
  contactName: true,
  contactEmail: true,
  billingEmail: true,
  externalContentVisible: true,
  ndaSigned: true,
  masterAgreementSigned: true,
} as const;

const detailFields = {
  ...companyFields,
  invoiceRegistrationNumber: true,
  dispatchLicenseNumber: true,
  hasPrivacyMark: true,
  hasIsms: true,
  headOfficeAddress: true,
  businessDescription: true,
  paymentTerms: true,
  ndaSignedOn: true,
  ndaDocumentUrl: true,
  masterAgreementSignedOn: true,
  masterAgreementDocumentUrl: true,
} as const;

export type PartnerDirectoryCompany = NonNullable<Awaited<ReturnType<typeof readPartnerDirectoryEntry>>>['company'];

export async function listPartnerDirectory(ctx: AuthenticatedTenantCtx, query: string, page: number, limit: number) {
  if (ctx.partnerCompanyId !== null) return { rows: [], total: 0, page: 1 };

  // 部分一致の記号を、会社名に含まれる文字として扱う。
  const literal = query.replace(/[\\%_]/g, '\\$&');
  const where = literal ? { name: freeWordFilter(literal) } : {};
  return withTenant(ctx, async (db) => {
    const total = await db.partnerCompany.count({ where });
    const current = Math.min(page, Math.max(1, Math.ceil(total / limit)));
    const rows = await db.partnerCompany.findMany({
      where,
      select: companyFields,
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      skip: (current - 1) * limit,
      take: limit,
    });
    return { rows, total, page: current };
  }, { isolationLevel: 'Serializable' });
}

export async function readPartnerDirectoryEntry(ctx: AuthenticatedTenantCtx, id: string) {
  if (ctx.partnerCompanyId !== null) return null;

  return withTenant(ctx, async (db) => {
    const entry = await db.partnerCompany.findFirst({
      where: { id },
      select: {
        ...detailFields,
        chatThreads: {
          where: { kind: 'COMPANY' },
          orderBy: [{ lastMessageAt: { sort: 'desc', nulls: 'last' } }, { id: 'desc' }],
          select: { id: true },
          take: 1,
        },
      },
    });
    if (entry === null) return null;
    const { chatThreads: [companyThread], ...company } = entry;

    const memberships = await db.membership.findMany({
      where: { partnerCompanyId: company.id, revokedAt: null },
      select: { userId: true },
    });
    const users = memberships.length === 0 ? [] : await db.user.findMany({
      where: { id: { in: memberships.map(({ userId }) => userId) }, ownerPartnerCompanyId: company.id, disabledAt: null },
      select: { id: true, displayName: true, email: true, phoneNumber: true },
      orderBy: [{ displayName: 'asc' }, { id: 'asc' }],
    });

    return { company, members: users, companyThreadId: companyThread?.id ?? null };
  });
}

export function canManagePartnerDirectory(ctx: AuthenticatedTenantCtx, area: 'basic' | 'status') {
  return ctx.partnerCompanyId === null
    && (ctx.role === 'OWNER' || ctx.role === 'ADMIN' || (area === 'status' && ctx.role === 'SALES'))
    && executionDenialMessageKey(ctx.lifecycleState) === null;
}

export async function updatePartnerDirectoryEntry(
  ctx: AuthenticatedTenantCtx,
  id: string,
  { section, ...data }: z.output<typeof partnerDetailPreferencesSchema>,
) {
  if (!canManagePartnerDirectory(ctx, section === 'basic' ? 'basic' : 'status')) return false;

  return withTenant(ctx, async (db) => {
    const result = await db.partnerCompany.updateMany({ where: { id }, data });
    if (result.count !== 1) return false;

    await writeAuditLog(db, {
      action: 'partner_company.directory_updated',
      actorKind: 'USER',
      actorId: ctx.userId,
      targetType: 'partner_company',
      targetId: id,
      summary: {
        section,
        ...('externalContentVisible' in data ? { externalContentVisible: data.externalContentVisible } : {}),
        ...('ndaSigned' in data ? { signed: data.ndaSigned } : {}),
        ...('masterAgreementSigned' in data ? { signed: data.masterAgreementSigned } : {}),
      },
    });
    return true;
  });
}
