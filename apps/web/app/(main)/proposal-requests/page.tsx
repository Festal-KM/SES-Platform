// apps/web/app/(main)/proposal-requests/page.tsx
// `S-017` 提案依頼の一覧。docs/04 §S-017 / `F-018` / docs/05 §6.5 #32 / #35。T-08-06。
//
// 🔴 **ロールで到達を止めない**（docs/04 §S-017 の必要ロールは全ロール）。ホストも取引先も `VIEWER` も
//    到達してよい。見えるものが変わるのはロール判定ではなく `proposal_requests` の RLS（C5 PARTY。取引先は
//    依頼先 = 自社の行だけ）と、`listProposalRequests` の所属による型の分岐（`HostProposalRequestView` /
//    `PartnerProposalRequestView`）である。
// 🔴 **一覧はサーバコンポーネントから `listProposalRequests` を直接読む**（自己 fetch しない。`S-005` / `S-016`
//    と同じ）。`GET /api/proposal-requests`（#32）と**同じ関数**を通るので、画面と API で母集団・並び・型が
//    ずれない。
// 🔴 **`AuditLog` を書かない。** 依頼の一覧は `BR-27` の閲覧記録の対象（エンジニア詳細・スキルシート・案件詳細）
//    ではない。記録するのは発行（`proposal_request.create`）と取り下げ（`proposal_request.update`）であり、
//    それぞれ業務トランザクション内で書かれる。
// 🔴 取り下げの導線は `PROPOSAL_REQUEST_ISSUER_ROLES`（`#35` と同じ定数）× テナントが実行可のときだけ描く。
//    書き写さない —— 画面と API で食い違うと「押せるのに 403」/「押せないのに API は通る」になる。
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { t } from '@ses/i18n';
import { PageBody } from '@ses/ui';
import { executionDenialMessageKey } from '../../../lib/api/guards';
import { resolveTenantCtxOutcome } from '../../../lib/auth/session';
import {
  hostProposalRequestRows,
  partnerProposalRequestRows,
  proposalRequestsHref,
  proposalRequestStateOptions,
  PROPOSAL_REQUESTS_PATH,
} from '../../../lib/proposal-requests/list-rows';
import { isProposalRequestIssuerRole } from '../../../lib/proposal-requests/policy';
import { proposalRequestListQuerySchema } from '../../../lib/proposal-requests/schemas';
import { listProposalRequests } from '../../../lib/proposal-requests/service';
import { PollingRefresher } from '../_shared/polling-refresher';
import { ProposalRequestScreen } from './proposal-request-screen';
import { proposalRequestScreenMessages } from './request-props';
import { ProposalExchangeNavigation } from '../_shared/proposal-exchange-navigation';
import { PageHeading } from '../_shell/page-heading';
import { PROPOSAL_REQUEST_LIST_TRAIL } from '../../../lib/shell/page-trail';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: t('shell.nav.proposals') };

/** `S-010`（案件一覧）。ホストの初回空の導線（`S-016` は案件起点なので、案件から入る）。 */
const PROJECTS_HREF = '/projects';

/**
 * 🔴 T-08-07: ホストの一覧の再読込間隔（`docs/04` §S-017「ホスト側の一覧はポーリングで反映（60 秒）」）。
 *    取引先には掛けない —— 取引先の行は自分の操作（`S-018`）でしか動かず、ホストの取り下げは開いたときに分かればよい。
 */
const HOST_POLL_INTERVAL_MS = 60_000;

export default async function ProposalRequestsPage({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const outcome = await resolveTenantCtxOutcome();
  if (outcome.status === 'UNAUTHENTICATED') redirect('/signin');
  if (outcome.status === 'TWO_FACTOR_REQUIRED') redirect('/signin?step=2fa');
  const ctx = outcome.ctx;

  // 🔴 API と**同じスキーマ**で検証する。壊れた条件は素の URL へ戻す（`S-005` と同じ判断）。
  const parsed = proposalRequestListQuerySchema.safeParse(await searchParams);
  if (!parsed.success) redirect(PROPOSAL_REQUESTS_PATH);
  const query = parsed.data;

  const view = await listProposalRequests(ctx, query);
  const rows =
    view.audience === 'HOST' ? hostProposalRequestRows(view.items) : partnerProposalRequestRows(view.items);
  const filtered = query.state !== undefined;
  // 🔴 `F-004 AC-7`: 停止中・解約手続き中は取り下げの操作を出さず、理由を表示する（閲覧は可能）。
  const denialKey = executionDenialMessageKey(ctx.lifecycleState);

  return (
    // 🔴 幅は `PageBody` の 3 クラスが決める（`docs/04` §7.1 / `U-23`）。`S-017` は**クラス B = 分割**で
    //    あり（🔴 **改訂 26（2026-10-03）で A → B に移った** —— 実装が「一覧 + 選択中の 1 件のパネル」で
    //    あり、§7.1 の定義上クラス B である。§7.1 は「どの画面も 1 つのクラスにしか属さない」）、
    //    画面ファイルに `max-w-*` を書かない（検査 (c) / (k)）。
    //    ⚠️ 選択した依頼のパネルは**画面の内側**の副カラムである（`PageBody` の `aside` スロットを
    //       使えない理由は `proposal-request-screen.tsx` 冒頭の 🔴 = 表とパネルが同じクライアント
    //       状態を共有するため）。寸法は `@ses/ui` の `PAGE_BODY_ASIDE_WIDTH_CLASSES` から取る。
    <main className="py-6">
      <PageBody widthClass="split">
        <PageHeading trail={PROPOSAL_REQUEST_LIST_TRAIL} title={t('shell.nav.proposals')} />
        <ProposalExchangeNavigation
          audience={view.audience}
          currentPath={PROPOSAL_REQUESTS_PATH}
          listLabel="proposals.exchange.projects"
        />
        {/* 🔴 応諾の反映（`ACCEPTED`）はホストの一覧を 60 秒ごとに読み直して拾う（選択状態は保つ）。 */}
        {view.audience === 'HOST' ? <PollingRefresher intervalMs={HOST_POLL_INTERVAL_MS} /> : null}
        <ProposalRequestScreen
          rows={rows}
          stateOptions={proposalRequestStateOptions()}
          stateValue={query.state ?? ''}
          filtered={filtered}
          // 🔴 取り下げの可否はロール（`#35` と同じ定数）。所属の軸は `listProposalRequests` の型分岐が持つ。
          canAct={view.audience === 'HOST' && isProposalRequestIssuerRole(ctx.role)}
          denialMessage={denialKey === null ? null : t(denialKey)}
          nowMs={Date.now()}
          projectsHref={PROJECTS_HREF}
          listHref={PROPOSAL_REQUESTS_PATH}
          nextPageHref={view.nextCursor === null ? null : proposalRequestsHref(query, view.nextCursor)}
          firstPageHref={query.cursor === undefined ? null : proposalRequestsHref(query, null)}
          messages={proposalRequestScreenMessages({ audience: view.audience, filtered })}
        />
      </PageBody>
    </main>
  );
}
