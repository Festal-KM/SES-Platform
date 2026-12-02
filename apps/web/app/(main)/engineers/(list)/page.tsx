// apps/web/app/(main)/engineers/(list)/page.tsx
// `S-005` エンジニア台帳（一覧・複合検索）。docs/04 §S-005 / `F-009` / docs/05 §6.4 #15。
// T-05-09（骨格）→ T-06-04（検索条件）→ T-06-05（並びの説明の判定を `@ses/db` の 1 本に寄せた）。
//
// 🔴 **ロールで到達を止めない**（docs/04 §S-005 の必要ロールは全ロール）。取引先も `VIEWER` も
//    この画面に到達してよい —— 見えるものが変わるのはロール判定ではなく `engineers` の
//    RLS（C3 OWNER_SCOPED）である。ロールで分けるのは「人材を登録」の導線だけ。
// 🔴 **一覧はサーバコンポーネントから `listEngineers` を直接読む**（自己 fetch しない。
//    `S-009` / `S-014` / `S-007` と同じ方針）。`GET /api/engineers`（#15）と**同じ関数**を通るので、
//    画面と API で母集団・並び順・件数がずれない。
// 🔴 **監査ログを書かない。** `BR-27` / `F-008 AC-4` の記録対象は「エンジニア**詳細**の閲覧」で
//    あり、docs/04 §S-005 も記録を行クリック（→ `S-006`）に置いている
//    （理由は `lib/engineers/list.ts` 冒頭 / docs/05 §6.4「#15 の実装の決着」）。
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
// 🔴 T-06-05: 「適合が並びに効くか」の判定は `@ses/db` の `search/engineers.ts` に 1 本化した
//    （画面の説明文と母集団の分割が同じ関数を通る）。ここに条件式を書き写さない。
import { ordersByFit } from '@ses/db';
import { t } from '@ses/i18n';
import { PageBody, CONTENT_PADDING_Y_CLASS, cn } from '@ses/ui';
import { resolveTenantCtxOutcome } from '../../../../lib/auth/session';
import { listEngineers, listEngineersWithPanels } from '../../../../lib/engineers/list';
import {
  activeEngineerFilters,
  engineerListDescription,
  engineerListHref,
  engineerListPrimaryAction,
  engineerListRows,
  engineerPanelTab,
  engineerPopulationLabel,
  hasEngineerListFilters,
  ENGINEER_LIST_PATH,
  ENGINEER_PANEL_TAB_DEFAULT,
  ENGINEER_PANEL_TAB_PARAM,
  type EngineerPanelTab,
} from '../../../../lib/engineers/list-rows';
import { engineerListQuerySchema } from '../../../../lib/engineers/schemas';
import { listSkills } from '../../../../lib/skills/service';
import { toJstIsoDay } from '../../../../lib/format/datetime';
import {
  engineerAvailabilityFilterOptions,
  engineerLedgerScreenMessages,
  engineerPrefectureFilterOptions,
  engineerRemoteFilterOptions,
  engineerSkillModeOptions,
} from '../list-props';
import { EngineerLedgerScreen } from '../engineer-ledger-screen';
import { PageHeading } from '../../_shell/page-heading';
import { isPageActionRole, ENGINEER_LIST_TRAIL } from '../../../../lib/shell/page-trail';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const outcome = await resolveTenantCtxOutcome();
  const own = outcome.status === 'AUTHENTICATED' && outcome.ctx.partnerCompanyId === null;
  return { title: t(own ? 'engineers.searchPanel.title' : 'engineers.list.title') };
}

export default async function EngineerLedgerPage({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const outcome = await resolveTenantCtxOutcome();
  if (outcome.status === 'UNAUTHENTICATED') redirect('/signin');
  if (outcome.status === 'TWO_FACTOR_REQUIRED') redirect('/signin?step=2fa');

  const ctx = outcome.ctx;
  // 🔴 API と**同じスキーマ**で検証する（不正なカーソル・未知の値が Prisma に届かない。
  //    `pagination.ts` / `query-filters.ts`）。画面では 400 を出す先が無いので、壊れた条件は
  //    素の一覧へ戻す（URL も揃える）—— 黙って無視すると、URL には残っているのに
  //    効いていない状態になる。
  const rawParams = await searchParams;
  const parsed = engineerListQuerySchema.safeParse(rawParams);
  if (!parsed.success) redirect(ENGINEER_LIST_PATH);

  const query = parsed.data;
  // 🔴 スキルの選択肢は `#23` と**同じ関数**（`listSkills`）から引く（`S-007` と同じ方針。
  //    2 本あると、検索の選択肢と登録の選択肢で辞書がずれる）。
  const isPartner = ctx.partnerCompanyId !== null;
  // ✅ 2026-12-02: ホストは人材サマリ用の値（全スキルの経験年数・公開メモ・内部メモ）も読む。
  //    🔴 API（#15）は `listEngineers` のまま（メモを API の一覧に流さない）。
  const [view, skills] = await Promise.all([
    isPartner ? listEngineers(ctx, query).then((list) => ({ ...list, panels: undefined })) : listEngineersWithPanels(ctx, query),
    listSkills(ctx, {}),
  ]);
  const skillOptions = skills.items.map((skill) => ({ value: skill.id, label: skill.name }));
  const skillNames = new Map(skills.items.map((skill) => [skill.id, skill.name]));
  const filtered = hasEngineerListFilters(query);
  // ✅ 2026-12-02: コピペ用サマリの「即日～」は JST の今日で判定する（サーバで組む = 描画で揺れない）。
  const rows = engineerListRows(view.items, view.panels === undefined ? undefined : { panels: view.panels, today: toJstIsoDay(new Date()) });
  const selected = typeof rawParams['selected'] === 'string' ? rawParams['selected'] : undefined;
  const selectedRow = rows.find((row) => row.id === selected) ?? rows[0] ?? null;
  // ✅ 2026-12-02: 人材サマリのタブ（`?panelTab=`。表示の状態であり API には渡さない）。
  const panelTab = engineerPanelTab(rawParams[ENGINEER_PANEL_TAB_PARAM]);
  // 🔴 行を開く URL も、タブを開く URL も、検索条件・ページ・開いている行・タブを保つ
  //    （行を次々に開いてコピペ用サマリを取るときに、毎回タブを押し直さない）。
  const panelHref = (id: string, tab: EngineerPanelTab) => {
    const url = new URL(engineerListHref(query, query.cursor ?? null), 'http://localhost');
    url.searchParams.set('selected', id);
    if (tab !== ENGINEER_PANEL_TAB_DEFAULT) url.searchParams.set(ENGINEER_PANEL_TAB_PARAM, tab);
    return `${url.pathname}${url.search}`;
  };
  const selectHrefOf = (id: string) => panelHref(id, panelTab);
  // 🔴 `VIEWER` は `S-007` に到達できない（docs/04 §S-007 権限差分）。押しても戻されるだけの
  //    導線を描かない。⚠️ 拒否の本体は `#16` のガードと `S-007` のリダイレクトである。
  const canRegister = ctx.role !== 'VIEWER';

  return (
    // 🔴 T-22-06: 幅は `PageBody` の 3 クラスが決める（`docs/04` §7.1 / `U-23`）。`S-005` は
    //    **クラス A = 全幅**である。**画面ファイルに `max-w-*` を書かない**
    //    （`tests/static/ui-screen-width.test.ts` (c) / `ui-width-class-coverage.test.ts` (k)）——
    //    旧 `max-w-6xl` は 1920px のディスプレイで 8 列 + 12 行を成立させられなかった。
    <main className={cn(CONTENT_PADDING_Y_CLASS, 'min-h-full bg-bg-subtle')}>
      <PageBody widthClass="full">
      {/* 🔴 primary は帯の 1 つだけ（§7.6）。`ACTION` なので `canAct` が偽のロールには
          描かれない（`PageHeading`）。**判定の出所は `canRegister` の 1 つ**であり、
          `engineerListPrimaryAction` が `null` を返す側と二重の壁になっている。
          ⚠️ testid（`engineer-list-register`）は移設前から凍結されている値である（`U-22`）。 */}
      <PageHeading
        trail={ENGINEER_LIST_TRAIL}
        title={t(isPartner ? 'engineers.list.title' : 'engineers.searchPanel.title')}
        primaryAction={isPartner ? engineerListPrimaryAction(canRegister) : canRegister ? { labelKey: 'engineers.searchPanel.register', href: '/engineers/new', kind: 'ACTION' } : null}
        canAct={isPageActionRole(ctx.role)}
        testId="engineer-list-register"
      />
      {/* 🔴 帯の「説明 1 行」（`docs/04` §3.1）。母集団が違うので文も違う（§3.2 項目 2）。
          `S-010` と同じ形で帯の直下に置く（`PageHeader` は説明の prop を持たない）。 */}
      {isPartner ? <p className="mb-4 text-body text-fg-muted" data-testid="engineer-list-description">
        {engineerListDescription(isPartner)}
      </p> : null}
      <EngineerLedgerScreen
        rows={rows}
        selectedRow={isPartner ? undefined : selectedRow}
        selectHrefOf={isPartner ? undefined : selectHrefOf}
        panelTab={isPartner ? undefined : panelTab}
        panelTabHrefOf={isPartner || selectedRow === null ? undefined : (tab) => panelHref(selectedRow.id, tab)}
        filters={{
          q: query.q ?? '',
          keywordGroups: query.keywordGroups ?? '',
          skills: query.skills ?? [],
          skillYears: query.skillYears ?? [],
          skillMode: query.skillMode,
          yearsMin: query.yearsMin === undefined ? '' : String(query.yearsMin),
          priceMin: query.priceMin === undefined ? '' : String(query.priceMin),
          priceMax: query.priceMax === undefined ? '' : String(query.priceMax),
          availableBy: query.availableBy ?? '',
          residencePrefecture: query.residencePrefecture ?? '',
          prefecture: query.prefecture ?? '',
          remote: query.remote ?? '',
          workStyle: query.workStyle ?? '',
          availability: query.availability ?? '',
          utilizationBand: query.utilizationBand ?? '',
          onlyInTime: query.onlyInTime,
          onlyCommutable: query.onlyCommutable,
        }}
        skillOptions={skillOptions}
        skillModeOptions={engineerSkillModeOptions}
        prefectureOptions={engineerPrefectureFilterOptions}
        remoteOptions={engineerRemoteFilterOptions}
        availabilityOptions={engineerAvailabilityFilterOptions}
        activeFilters={activeEngineerFilters(query, skillNames)}
        searchScope={isPartner ? undefined : { tenantId: ctx.tenantId, userId: ctx.userId }}
        // 🔴 取引先には所属区分の列を出さない（docs/04 §S-005 権限差分）。出所は ctx である。
        showOwnershipColumn={!isPartner}
        // 🔴 導線は帯へ移したので、本体が使うのは「理由テキストを出すか」の判定だけである。
        canRegister={canRegister}
        // 🔴 ページングのリンクは**検索条件を保つ**（`engineerListHref`）。
        nextPageHref={view.nextCursor === null ? null : engineerListHref(query, view.nextCursor)}
        firstPageHref={query.cursor === undefined ? null : engineerListHref(query, null)}
        messages={engineerLedgerScreenMessages({
          populationLabel: engineerPopulationLabel(ctx.partnerCompanyId, view.total),
          isPartner,
          filtered,
          // 🔴 並びの説明を切り替える判定は `engineerSearchPlan` と**同じ関数**である
          //    （`@ses/db` の `ordersByFit`）。条件式をここに書き写すと、並びは分割したのに
          //    説明は分割前のまま（またはその逆）が静かに起きる ＝ 説明が嘘になる。
          ordersByFit: ordersByFit(query),
          checkboxOn: query.onlyInTime || query.onlyCommutable,
        })}
      />
      </PageBody>
    </main>
  );
}
