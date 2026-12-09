// apps/web/app/(main)/proposals/(list)/page.tsx
// `S-019` 提案一覧。docs/04 §S-019 / `F-024 AC-2` `AC-3` / docs/05 §6.5 #45。T-09-09。
// 🔴 **Tier 2（モバイル閲覧可）。**
//
// 🔴 **ロールで到達を止めない**（docs/04 §S-019 の必要ロールは全ロール）。ホストも取引先も `VIEWER` も到達してよい。見えるものが
//    変わるのはロール判定ではなく `proposals` の RLS（C5 PARTY。取引先は自社が作成した行だけ）と、`listProposals` の所属による
//    型の分岐（`HostProposalListItem` / `PartnerProposalListItem`）である（`F-024 AC-3`）。
// 🔴 **一覧はサーバコンポーネントから `listProposals` を直接読む**（自己 fetch しない。`S-017` / `S-022` と同じ）。
//    `GET /api/proposals`（#45）と**同じ関数**を通るので、画面と API で母集団・並び・型・`byState` がずれない。
// 🔴 **`AuditLog` を書かない。** 提案の一覧は `BR-27` の閲覧記録の対象ではない。
// 🔴 ルートグループ `(list)` に置く理由: `proposals/` 直下に `loading.tsx` / `error.tsx` を置くと `[id]` / `new` / `send-failures` まで
//    包んでしまう（`tests/static/route-boundaries.test.ts`。`projects/(list)` と同じ判断）。
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { t } from '@ses/i18n';
import { PageBody } from '@ses/ui';
import { resolveTenantCtxOutcome } from '../../../../lib/auth/session';
import { PROPOSALS_PATH, proposalsHref } from '../../../../lib/proposals/hrefs';
import { listProposals } from '../../../../lib/proposals/list';
import {
  hostProposalListRows,
  isProposalApprovalQueue,
  isProposalListFiltered,
  partnerProposalListRows,
  proposalListPageSize,
  proposalListSummary,
  proposalRequestStateChips,
  proposalStateChips,
} from '../../../../lib/proposals/list-rows';
import { proposalListQuerySchema } from '../../../../lib/proposals/schemas';
import { proposalListScreenMessages } from './list-props';
import { ProposalListScreen } from './proposal-list-screen';
import { ProposalExchangeNavigation } from '../../_shared/proposal-exchange-navigation';
import { PageHeading } from '../../_shell/page-heading';
import { PROPOSAL_LIST_TRAIL } from '../../../../lib/shell/page-trail';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: t('shell.nav.proposals') };

/** `S-010`（案件一覧）。初回空の導線（`S-016` は案件起点なので、案件から入る）。 */
const PROJECTS_HREF = '/projects';
/** `S-017`（提案依頼の一覧）。提案依頼のブロックの導線。 */
const PROPOSAL_REQUESTS_HREF = '/proposal-requests';

export default async function ProposalListPage({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const outcome = await resolveTenantCtxOutcome();
  if (outcome.status === 'UNAUTHENTICATED') redirect('/signin');
  if (outcome.status === 'TWO_FACTOR_REQUIRED') redirect('/signin?step=2fa');
  const ctx = outcome.ctx;

  // 🔴 API と**同じスキーマ**で検証する。壊れた条件は素の URL へ戻す（`S-017` と同じ判断）。
  const { view: rawView, ...raw } = await searchParams;
  const host = ctx.partnerCompanyId === null;
  // 既存の承認キュー・案件別導線は、従来の社内管理と同じ母集団で開く。
  const inbox = host && rawView === 'inbox';
  const drafts = !host && rawView === 'drafts';
  const sent = !host && rawView === 'sent';
  const mode = inbox ? 'inbox' : host ? 'management' : drafts ? 'drafts' : sent ? 'sent' : undefined;
  const listHref = mode === undefined ? PROPOSALS_PATH : `${PROPOSALS_PATH}?view=${mode}`;
  function pageHref(cursor: string | null) {
    const href = proposalsHref(query, cursor);
    return mode === undefined ? href : `${href}${href.includes('?') ? '&' : '?'}view=${mode}`;
  }
  const parsed = proposalListQuerySchema.safeParse(raw);
  if (!parsed.success) redirect(PROPOSALS_PATH);
  // 🔴 **承認キューは 25 行**（`docs/04` §7.1「承認キュー（`S-019` の承認待ちフィルタ）は 25 行」。
  //    理由は同表の「1 行あたりの情報量が多いため減らす」）。これは**表示密度の既定値の選び方**であり、
  //    `limit` は `proposalListQuerySchema` が元から持つ値である（API は変えていない）。
  //    🔴 URL に `?limit=` が明示されていればそれを優先する（黙って丸めない）。
  //    ⚠️ `proposalsHref` は `limit` を URL に載せないので、次ページでも同じ条件から 25 が再導出される。
  const state = inbox || sent ? parsed.data.state?.filter((value) => value !== 'DRAFT') : parsed.data.state;
  const query = {
    ...parsed.data,
    state: drafts ? ['DRAFT' as const] : state?.length ? state : undefined,
    limit: proposalListPageSize({
      state: parsed.data.state,
      limitSpecified: raw.limit !== undefined,
      parsedLimit: parsed.data.limit,
    }),
  };

  const now = new Date();
  const view = await listProposals(ctx, query, { receivedFromPartners: inbox, omitDrafts: sent });
  const rows = view.audience === 'HOST' ? hostProposalListRows(view.items, now) : partnerProposalListRows(view.items, now);
  const filtered = isProposalListFiltered({ ...query, state: drafts ? undefined : query.state });
  const exchange = inbox || sent || drafts;
  const summary = proposalListSummary(view.audience, view.total, view.byState);
  const lead = inbox ? t('proposals.exchange.inboxScope') : sent ? t('proposals.exchange.sentScope') : drafts ? t('proposals.exchange.draftScope') : summary.lead;
  const hiddenFilters = [
    ...(mode === undefined ? [] : [{ name: 'view' as const, value: mode }]),
    ...(query.projectId === undefined ? [] : [{ name: 'projectId' as const, value: query.projectId }]),
    ...(query.engineerId === undefined ? [] : [{ name: 'engineerId' as const, value: query.engineerId }]),
  ];

  return (
    // 🔴 T-22-06: 幅は `PageBody` の 3 クラスが決める（`docs/04` §7.1 / `U-23`）。`S-019` は
    //    **クラス A = 全幅**である。画面ファイルに `max-w-*` を書かない（検査 (c) / (k)）。
    <main className="py-6">
      <PageBody widthClass="full">
        <PageHeading trail={PROPOSAL_LIST_TRAIL} title={t('shell.nav.proposals')} />
        <ProposalExchangeNavigation
          audience={view.audience}
          currentPath={exchange ? PROPOSALS_PATH : ''}
          listLabel={drafts ? 'proposals.exchange.drafts' : exchange || !host ? 'proposals.exchange.people' : 'proposals.exchange.internal'}
          related={inbox
            ? { href: PROPOSALS_PATH, label: 'proposals.exchange.internal' }
            : sent
              ? { href: '/proposals?view=drafts', label: 'proposals.exchange.drafts' }
              : drafts ? { href: '/proposals?view=sent', label: 'shell.section.proposals.sent' } : undefined}
        />
        <ProposalListScreen
          audience={view.audience}
          approvalQueue={isProposalApprovalQueue(query.state)}
          rows={rows}
          summary={{ ...summary, lead }}
          showRequestSummary={!exchange}
          stateChips={drafts ? [] : proposalStateChips(view.byState, query.state).filter((chip) => !exchange || chip.state !== 'DRAFT')}
          requestChips={proposalRequestStateChips(view.requestsByState)}
          requestsHref={PROPOSAL_REQUESTS_HREF}
          qValue={query.q ?? ''}
          hiddenFilters={hiddenFilters}
          filtered={filtered}
          listHref={listHref}
          projectsHref={PROJECTS_HREF}
          nextPageHref={view.nextCursor === null ? null : pageHref(view.nextCursor)}
          firstPageHref={query.cursor === undefined ? null : pageHref(null)}
          messages={proposalListScreenMessages({ filtered, inbox, sent, drafts })}
        />
      </PageBody>
    </main>
  );
}
