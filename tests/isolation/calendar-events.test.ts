import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { ISOLATION_SEED_IDS, runSeed } from '@ses/db/seed';
import { createUnextendedClient, runUnextended, type UnextendedClient } from '@ses/db/testing';
import { startIsolationDatabase, type IsolationDatabase } from './support/postgres.js';

let database: IsolationDatabase;
let client: UnextendedClient;
const [tenant, otherTenant] = ISOLATION_SEED_IDS.tenants;
const [partner, anotherPartner] = tenant.partners;
const host = { tenantId: tenant.tenantId, partnerCompanyId: null, actorUserId: tenant.hostUserId };
const colleague = { ...host, actorUserId: tenant.hostOwnerUserId };

beforeAll(async () => {
  database = await startIsolationDatabase({ seed: 'none' });
  await runSeed({ appEnv: 'development', databaseUrl: database.superuserUrl, preset: 'isolation',
    reset: true, now: new Date('2026-12-07T00:00:00Z') });
  client = createUnextendedClient(database.tenantUrl);
}, 600_000);

afterAll(async () => {
  await client?.$disconnect();
  await database?.stop();
});

it('共有済みの予定だけを同じ所属から読め、本人だけが変更できる', async () => {
  const sharedId = randomUUID();
  const privateId = randomUUID();
  const partnerId = randomUUID();
  const invitedId = randomUUID();
  const write = { tenantId: tenant.tenantId, day: '2026-12-07', start: '09:00', end: '10:00', meeting: '' };
  await runUnextended(client, host, (tx) => tx.calendarEvent.createMany({ data: [
    { ...write, id: sharedId, ownerId: host.actorUserId, title: '共有予定', shared: true },
    { ...write, id: privateId, ownerId: host.actorUserId, title: '非公開予定' },
    { ...write, id: invitedId, ownerId: host.actorUserId, title: '招待予定', invitedUserIds: [colleague.actorUserId, partner.userId] },
  ] }));
  const partnerScope = { tenantId: tenant.tenantId, actorUserId: partner.userId, partnerCompanyId: partner.partnerCompanyId };
  await runUnextended(client, partnerScope, (tx) => tx.calendarEvent.create({
    data: { ...write, id: partnerId, ownerId: partner.userId, title: '取引先内の共有予定', shared: true },
  }));

  const readIds = (context: typeof host | typeof partnerScope) =>
    runUnextended(client, context, async (tx) => (await tx.calendarEvent.findMany({
      select: { id: true }, orderBy: { id: 'asc' },
    })).map(({ id }) => id));

  expect(await readIds(host)).toEqual([privateId, sharedId, invitedId].sort());
  expect(await readIds(colleague)).toEqual([sharedId, invitedId].sort());
  expect(await readIds(partnerScope)).toEqual([partnerId]);
  expect(await readIds({ tenantId: tenant.tenantId, actorUserId: anotherPartner.userId,
    partnerCompanyId: anotherPartner.partnerCompanyId })).toEqual([]);
  expect(await readIds({ tenantId: otherTenant.tenantId, actorUserId: otherTenant.hostUserId,
    partnerCompanyId: null })).toEqual([]);

  const changed = await runUnextended(client, colleague, (tx) =>
    tx.calendarEvent.updateMany({ where: { id: sharedId }, data: { title: '越権更新' } }));
  const removed = await runUnextended(client, colleague, (tx) =>
    tx.calendarEvent.deleteMany({ where: { id: sharedId } }));
  expect(changed.count).toBe(0);
  expect(removed.count).toBe(0);
  expect(await readIds(colleague)).toEqual([sharedId, invitedId].sort());
});
