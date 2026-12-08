import { freeWordFilter, withTenant, type AuthenticatedTenantCtx } from '@ses/db';
import { toSnapshotSkills } from '../proposals/views';

export const PARTNER_LIST_LIMIT = 25;

export function partnerListQuery(params: { q?: string | string[]; page?: string | string[] }) {
  return {
    q: typeof params.q === 'string' ? params.q.trim().slice(0, 100) : '',
    page: typeof params.page === 'string' && /^\d{1,7}$/.test(params.page) ? Math.max(1, Number(params.page)) : 1,
  };
}

export type PartnerListQuery = ReturnType<typeof partnerListQuery>;

const filter = (q: string) => freeWordFilter(q.replace(/[\\%_]/g, '\\$&'));
const pageOf = (page: number, total: number) => Math.min(page, Math.max(1, Math.ceil(total / PARTNER_LIST_LIMIT)));
const submittedPartnerProposal = { submittedAt: { not: null }, ownerPartnerCompany: { isNot: null } } as const;

export async function readPartnerProjects(ctx: AuthenticatedTenantCtx, query: PartnerListQuery) {
  if (ctx.partnerCompanyId !== null) return { rows: [], total: 0, page: 1 };
  const where = {
    sourceKind: 'PARTNER',
    ...(query.q ? { name: filter(query.q) } : {}),
  };
  return withTenant(ctx, async (db) => {
    const total = await db.project.count({ where });
    const page = pageOf(query.page, total);
    const rows = await db.project.findMany({
      where,
      select: {
        id: true, name: true, status: true, startDate: true, prefecture: true,
        requirements: { where: { kind: 'MUST', skillId: { not: null } }, orderBy: { id: 'asc' },
          select: { skill: { select: { name: true } } } },
      },
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * PARTNER_LIST_LIMIT,
      take: PARTNER_LIST_LIMIT,
    });
    return { rows, total, page };
  }, { isolationLevel: 'Serializable' });
}

export async function readPartnerEngineers(ctx: AuthenticatedTenantCtx, query: PartnerListQuery) {
  if (ctx.partnerCompanyId !== null) return { rows: [], total: 0, page: 1 };
  // 提出済みの提案に含まれる凍結情報を使用し、取引先の人材台帳にはアクセスしない。
  const where = {
    proposal: submittedPartnerProposal,
    ...(query.q ? {
      OR: [{ prefecture: filter(query.q) }, { proposal: { project: { name: filter(query.q) } } }],
    } : {}),
  };
  return withTenant(ctx, async (db) => {
    const total = await db.engineerSnapshot.count({ where });
    const page = pageOf(query.page, total);
    const rows = await db.engineerSnapshot.findMany({
      where,
      select: {
        id: true, proposalId: true, skills: true, availableFrom: true, prefecture: true, remoteMode: true,
        proposal: { select: { project: { select: { name: true } } } },
      },
      orderBy: [{ frozenAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * PARTNER_LIST_LIMIT,
      take: PARTNER_LIST_LIMIT,
    });
    return { rows: rows.map(({ skills, ...row }) => ({ ...row, skills: toSnapshotSkills(skills) })), total, page };
  }, { isolationLevel: 'Serializable' });
}
