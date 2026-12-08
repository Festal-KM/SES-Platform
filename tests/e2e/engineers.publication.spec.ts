import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { GLOBAL_SKILL_IDS, ISOLATION_SEED_IDS } from '@ses/db/seed';
import { apiRequest } from './support/api';
import { hostOwner, openTenantSession, partnerSales } from './support/sessions';

test('自社人材を一部公開すると対象の会社の匿名一覧と検索にだけ表示され、解除で消える', async ({ browser }) => {
  const host = await openTenantSession(browser, hostOwner(1));
  const recipient = await openTenantSession(browser, partnerSales(1, 1));
  const other = await openTenantSession(browser, partnerSales(1, 2));
  try {
    const displayName = `公開しない氏名 ${randomUUID()}`;
    const created = await apiRequest(host.page, '/api/engineers', {
      method: 'POST',
      body: { displayName, skills: [{ skillId: GLOBAL_SKILL_IDS.Java, yearsOfExperience: 8, level: null }] },
    });
    expect(created.status, created.text).toBe(201);
    const { id } = JSON.parse(created.text) as { id: string };
    await host.page.goto(`/engineers/${id}`);
    const section = host.page.getByTestId('engineer-publication-section');
    await expect(section.getByText('非公開', { exact: true })).toBeVisible();
    await section.getByRole('button', { name: '一部公開する' }).click();
    const dialog = host.page.getByRole('dialog');
    const partner = ISOLATION_SEED_IDS.tenants[0].partners[0];
    await dialog.getByTestId(`engineer-publication-partner-${partner.partnerCompanyId}`).check();
    await dialog.getByRole('button', { name: '公開する', exact: true }).click();
    await expect(section.getByText('1社に公開中')).toBeVisible();

    await recipient.page.goto('/published-engineers');
    const search = recipient.page.locator('form[action="/published-engineers"]');
    await search.getByRole('searchbox', { name: 'スキルで検索' }).fill('Java');
    await search.getByRole('button', { name: '検索', exact: true }).click();
    const find = recipient.page.getByRole('cell', { name: 'Java', exact: true });
    await expect(find).toBeVisible();
    await expect(recipient.page.getByText(displayName, { exact: true })).toHaveCount(0);
    expect(await recipient.page.content()).not.toContain(id);
    await other.page.goto('/published-engineers?q=Java');
    await expect(other.page.getByText('該当する人材はありません。')).toBeVisible();

    host.page.once('dialog', (confirmation) => confirmation.accept());
    await section.getByRole('button', { name: '公開を解除', exact: true }).click();
    await expect(section.getByText('非公開', { exact: true })).toBeVisible();
    await recipient.page.reload();
    await expect(find).toHaveCount(0);
  } finally {
    await Promise.all([host.close(), recipient.close(), other.close()]);
  }
});
