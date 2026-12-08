import { freeWordFilter, TENANT_ROLES, withTenant, writeAuditLog, type AuthenticatedTenantCtx } from '@ses/db';
import { executionDenialMessageKey } from '../api/guards';

const companyFields = { id: true, name: true, contactName: true, contactEmail: true, billingEmail: true, externalContentVisible: true } as const;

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
    const company = await db.partnerCompany.findFirst({ where: { id }, select: companyFields });
    if (company === null) return null;

    const memberships = await db.membership.findMany({
      where: { partnerCompanyId: company.id, revokedAt: null },
      select: { userId: true, role: true },
    });
    const roleByUser = new Map(memberships.map(({ userId, role }) => [userId, role]));
    const users = memberships.length === 0 ? [] : await db.user.findMany({
      where: { id: { in: [...roleByUser.keys()] }, ownerPartnerCompanyId: company.id, disabledAt: null },
      select: { id: true, displayName: true },
      orderBy: [{ displayName: 'asc' }, { id: 'asc' }],
    });

    return {
      company,
      members: users.map((user) => ({
        ...user,
        role: TENANT_ROLES.find((role) => role === roleByUser.get(user.id)),
      })),
    };
  });
}

export function canManagePartnerDirectory(ctx: AuthenticatedTenantCtx) {
  return ctx.partnerCompanyId === null
    && (ctx.role === 'OWNER' || ctx.role === 'ADMIN')
    && executionDenialMessageKey(ctx.lifecycleState) === null;
}

export async function updatePartnerDirectoryEntry(
  ctx: AuthenticatedTenantCtx,
  id: string,
  data: { readonly externalContentVisible: boolean; readonly billingEmail: string | null },
) {
  if (!canManagePartnerDirectory(ctx)) return false;

  return withTenant(ctx, async (db) => {
    const result = await db.partnerCompany.updateMany({ where: { id }, data });
    if (result.count !== 1) return false;

    await writeAuditLog(db, {
      action: 'partner_company.directory_updated',
      actorKind: 'USER',
      actorId: ctx.userId,
      targetType: 'partner_company',
      targetId: id,
      summary: { externalContentVisible: data.externalContentVisible, billingEmailSet: data.billingEmail !== null },
    });
    return true;
  });
}
