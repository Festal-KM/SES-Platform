import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { configureTenantDb, disconnectTenantDb, withTenant, type AuthenticatedTenantCtx } from '@ses/db';
import { createUnextendedClient } from '@ses/db/testing';
import { ISOLATION_SEED_IDS, runSeed } from '@ses/db/seed';
import { buildTenantCtx } from '../../apps/web/lib/auth/tenant-context';
import { listPublishedEngineers, readEngineerPublication } from '../../apps/web/lib/engineers/publication';
import { startIsolationDatabase, type IsolationDatabase } from './support/postgres';

const authenticated = vi.fn<() => Promise<AuthenticatedTenantCtx>>();
vi.mock('../../apps/web/lib/auth/session', () => ({
  requireTenantCtx: () => authenticated(),
  readRequestMeta: async () => ({ ipAddress: null, deviceKind: 'desktop' }),
}));
const route = await import('../../apps/web/app/api/(main)/engineers/[id]/publication/route');

const [tenant, otherTenant] = ISOLATION_SEED_IDS.tenants;
const [first, second] = tenant.partners;
let database: IsolationDatabase;
let admin: ReturnType<typeof createUnextendedClient>;

beforeAll(async () => {
  database = await startIsolationDatabase({ seed: 'none' });
  await runSeed({ appEnv: 'development', databaseUrl: database.superuserUrl, preset: 'isolation', reset: true, now: new Date() });
  admin = createUnextendedClient(database.superuserUrl);
  configureTenantDb({ datasourceUrl: database.tenantUrl });
}, 600_000);

afterAll(async () => {
  await disconnectTenantDb();
  await admin?.$disconnect();
  await database?.stop();
});

async function build(id = tenant.tenantId, userId = tenant.hostUserId, partnerCompanyId: string | null = null) {
  const ctx = await buildTenantCtx({ tenantId: id, userId, partnerCompanyId, twoFactorVerified: true }, { deviceKind: 'desktop' });
  if (ctx === null) throw new Error('テスト用の認証コンテキストを作成できません');
  return ctx;
}

async function publish(ctx: AuthenticatedTenantCtx, publishMode: string, partnerCompanyIds: string[] = [],
  engineerId = tenant.hostEngineerId) {
  authenticated.mockResolvedValue(ctx);
  return route.PUT(new Request(`https://app.test/api/engineers/${engineerId}/publication`, {
    method: 'PUT', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ publishMode, partnerCompanyIds }),
  }), { params: Promise.resolve({ id: engineerId }) });
}

it('匿名項目のみを選択した取引先に公開し、全公開・非公開設定・解除に従う', async () => {
  const host = await build();
  const recipient = await build(tenant.tenantId, first.userId, first.partnerCompanyId);
  const unselected = await build(tenant.tenantId, second.userId, second.partnerCompanyId);
  const other = otherTenant.partners[0];
  const outside = await build(otherTenant.tenantId, other.userId, other.partnerCompanyId);
  expect(await listPublishedEngineers(recipient)).toEqual([]);
  expect((await publish(recipient, 'all-open')).status).toBe(403);
  expect((await publish(host, 'all-open', [], otherTenant.hostEngineerId)).status).toBe(404);
  expect((await publish(host, 'selected-open', [other.partnerCompanyId])).status).toBe(400);
  const selected = await publish(host, 'selected-open', [first.partnerCompanyId]);
  expect(selected.status, await selected.text()).toBe(200);

  const visible = await listPublishedEngineers(recipient);
  expect(visible).toHaveLength(1);
  expect(Object.keys(visible[0] ?? {}).sort()).toEqual([
    'availabilityBand', 'prefecture', 'priceBand', 'remoteMode', 'skills', 'yearsBand',
  ]);
  expect(await listPublishedEngineers(unselected)).toEqual([]);
  expect(await listPublishedEngineers(outside)).toEqual([]);
  expect(await withTenant(recipient, (db) => db.engineer.findMany({ where: { id: tenant.hostEngineerId } }))).toEqual([]);
  expect(await withTenant(recipient, (db) => db.engineerPublication.findMany())).toEqual([]);
  const gate = await admin.reviewGate.findFirstOrThrow({ where: { targetType: 'ENGINEER_PUBLISH' } });
  expect(gate).toMatchObject({ piiVerdict: 'PASS', commerceVerdict: 'PASS', consistencyVerdict: 'PASS' });

  expect((await publish(host, 'all-open')).status).toBe(200);
  expect((await readEngineerPublication(host, tenant.hostEngineerId)).choices.filter(({ published }) => published)).toHaveLength(2);
  expect(await listPublishedEngineers(unselected)).toHaveLength(1);
  await admin.partnerCompany.update({ where: { id: second.partnerCompanyId }, data: { externalContentVisible: false } });
  expect(await listPublishedEngineers(unselected)).toEqual([]);
  expect((await publish(host, 'selected-open', [second.partnerCompanyId])).status).toBe(400);
  expect((await publish(host, 'revoke')).status).toBe(200);
  expect(await listPublishedEngineers(recipient)).toEqual([]);
  expect(await listPublishedEngineers(unselected)).toEqual([]);
  expect(await admin.auditLog.count({ where: { action: 'engineer.publication_change' } })).toBe(3);
});
