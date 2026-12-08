import { freeWordFilter, TENANT_ROLES, withTenant, type AuthenticatedTenantCtx } from '@ses/db';

const companyFields = { id: true, name: true, contactName: true, contactEmail: true } as const;

export async function listPartnerDirectory(ctx: AuthenticatedTenantCtx, query: string) {
  if (ctx.partnerCompanyId !== null) return [];

  // 部分一致の記号を、会社名に含まれる文字として扱う。
  const literal = query.replace(/[\\%_]/g, '\\$&');
  return withTenant(ctx, (db) => db.partnerCompany.findMany({
    where: literal ? { name: freeWordFilter(literal) } : {},
    select: companyFields,
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
  }));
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
