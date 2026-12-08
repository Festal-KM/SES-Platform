import { freeWordFilter, isUnitPriceRangeInverted, PROJECT_LIST_ORDER_BY, projectSearchWhere, withTenant, type AuthenticatedTenantCtx } from '@ses/db';
import { withStartWindow } from '../projects/list';
import type { ProjectListQuery } from '../projects/schemas';
import { toSnapshotSkills } from '../proposals/views';

export const PARTNER_LIST_LIMIT = 25;

export function partnerListQuery(params: Record<string, string | string[] | undefined>) {
  return {
    q: typeof params.q === 'string' ? params.q.trim().slice(0, 100) : '',
    status: params.status === 'OPEN' || params.status === 'CLOSED' ? params.status : undefined,
    remote: params.remote === 'FULL_REMOTE' || params.remote === 'PARTIAL_REMOTE' || params.remote === 'ONSITE_ONLY' ? params.remote : undefined,
    limit: params.limit === '50' ? 50 : params.limit === '100' ? 100 : PARTNER_LIST_LIMIT,
    selected: typeof params.selected === 'string' ? params.selected : null,
    tab: params.panelTab === 'copy' ? 'copy' : 'basic',
    page: typeof params.page === 'string' && /^\d{1,7}$/.test(params.page) ? Math.max(1, Number(params.page)) : 1,
  } as const;
}

export type PartnerListQuery = ReturnType<typeof partnerListQuery>;

const filter = (q: string) => freeWordFilter(q.replace(/[\\%_]/g, '\\$&'));
const pageOf = (page: number, total: number, limit: number) => Math.min(page, Math.max(1, Math.ceil(total / limit)));
const submittedPartnerProposal = { submittedAt: { not: null }, ownerPartnerCompany: { isNot: null } } as const;

export async function readPartnerProjects(ctx: AuthenticatedTenantCtx, query: ProjectListQuery) {
  if (ctx.partnerCompanyId !== null || isUnitPriceRangeInverted(query)) return { rows: [], total: 0, page: 1 };
  const where = projectSearchWhere({
    ...withStartWindow(query, new Date()),
    sourceKind: 'PARTNER',
    status: 'OPEN',
    searchInternalRemarks: true,
  });
  return withTenant(ctx, async (db) => {
    const total = await db.project.count({ where });
    const page = pageOf(query.page ?? 1, total, query.limit);
    const rows = await db.project.findMany({
      where,
      select: {
        id: true, name: true, upperCompanyName: true, startDate: true, prefecture: true, remoteMode: true,
        requirements: { where: { kind: 'MUST', skillId: { not: null } }, orderBy: { id: 'asc' },
          select: { skill: { select: { name: true } } } },
      },
      orderBy: [...PROJECT_LIST_ORDER_BY],
      skip: (page - 1) * query.limit,
      take: query.limit,
    });
    return { rows, total, page };
  }, { isolationLevel: 'Serializable' });
}

export async function readPartnerEngineers(ctx: AuthenticatedTenantCtx, query: PartnerListQuery) {
  if (ctx.partnerCompanyId !== null) return { rows: [], total: 0, page: 1 };
  // 提出済みの提案に含まれる凍結情報を使用し、取引先の人材台帳にはアクセスしない。
  const where = {
    proposal: submittedPartnerProposal,
    ...(query.remote ? { remoteMode: query.remote } : {}),
    ...(query.q ? {
      OR: [{ prefecture: filter(query.q) }, { proposal: { project: { name: filter(query.q) } } }],
    } : {}),
  };
  return withTenant(ctx, async (db) => {
    const total = await db.engineerSnapshot.count({ where });
    const page = pageOf(query.page, total, query.limit);
    const rows = await db.engineerSnapshot.findMany({
      where,
      select: {
        id: true, proposalId: true, skills: true, availableFrom: true, prefecture: true, remoteMode: true,
        proposal: { select: { project: { select: { name: true } } } },
      },
      orderBy: [{ frozenAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * query.limit,
      take: query.limit,
    });
    return { rows: rows.map(({ skills, ...row }) => ({ ...row, skills: toSnapshotSkills(skills) })), total, page };
  }, { isolationLevel: 'Serializable' });
}
