// tests/static/auth-db-callers.test.ts
// T-03-01（docs/sprints/SP-03-auth-audit-admin0.md）。docs/05 §17.2 の方針（#3 / #20）に倣い、
// **認証コンテキストを組み立てられる場所**をコードの構造として固定する。
//
// 🔴 なぜ要るか（CLAUDE.md §3.1 / BR-03 / F-003 AC-1）:
//    `AuthenticatedTenantCtx` はブランド型で「`resolveTenantCtx` 以外が作れない」が、
//    **`resolveTenantCtx` 自体をどこからでも呼べる**なら、ハンドラが自前でセッションを解釈し、
//    ロールを詰めた ctx を組み立てられてしまう。呼び出し元を `apps/web/lib/auth/**` に限定し、
//    「セッション → ctx」の写像を 1 本に保つ。
//
// 🔴 `apps/worker/**` に `resolveTenantCtx` が現れないことも見る（docs/05 §17.2 #20 ①の前提。
//    ワーカーの ctx は常に `systemTenantCtx` であり、パートナー文脈を持てないことの根拠）。
//
// 🔴 対象ファイルは列挙せず、`apps/**` を走査して求める（新しいファイルが検査から漏れない）。
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..', '..');
const appsDir = path.join(repoRoot, 'apps');

const IGNORED_DIRECTORIES = new Set(['node_modules', '.next', 'dist', '.turbo']);
const SOURCE_EXTENSIONS = ['.ts', '.tsx', '.mts', '.cts'];

function listSourceFiles(dir: string): string[] {
  const entries = readdirSync(dir, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return IGNORED_DIRECTORIES.has(entry.name) ? [] : listSourceFiles(full);
    }
    return SOURCE_EXTENSIONS.includes(path.extname(entry.name)) ? [full] : [];
  });
}

function toRepoRelative(absolute: string): string {
  return path.relative(repoRoot, absolute).split(path.sep).join('/');
}

/**
 * 🔴 検査対象は **apps/** の非テストソース**である。
 *    ユニットテストは `vi.mock('@ses/db', …)` のように禁止対象の識別子を
 *    「モックの定義」として書く（`apps/web/lib/auth/credentials.test.ts`）。これは呼び出し経路ではなく、
 *    ここで落とすと「テストを書くと lint 相当の検査が落ちる」状態になり、検査自体が形骸化する。
 *    テストファイルは出荷されないため、境界の担保は非テストソースの走査で足りる。
 */
function isTestFile(absolutePath: string): boolean {
  return /\.test\.(ts|tsx|mts|cts)$/.test(absolutePath);
}

const allAppFiles = listSourceFiles(appsDir);
const appSourceFiles = allAppFiles.filter((file) => !isTestFile(file));

/**
 * コメント（`/* … *\/` と `//`）を落としたソース。
 * 設計意図をコメントに書いた行で検査が落ちないようにするための前処理であり、
 * 判定そのものは「コードとして書かれているか」だけを見る。
 */
function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((line) => line.split('//')[0] ?? '')
    .join('\n');
}

/** `identifier` に**コード上で**言及しているファイル（import・呼び出しのどちらでも）を返す。 */
function filesMentioning(identifier: string): string[] {
  const pattern = new RegExp(`\\b${identifier}\\b`);
  return appSourceFiles
    .filter((file) => pattern.test(stripComments(readFileSync(file, 'utf8'))))
    .map(toRepoRelative)
    .sort();
}

/** 🔴 それぞれの関数を呼んでよい場所（docs/05 §4.3 / §4.4.2 / §8.6 / §16.1）。 */
const ALLOWED_CALLERS: Readonly<Record<string, readonly string[]>> = {
  // 認証コンテキストの唯一の生成箇所。
  resolveTenantCtx: ['apps/web/lib/auth/tenant-context.ts'],
  loadTenantMembership: ['apps/web/lib/auth/tenant-context.ts'],
  // テナント確定前の限定スコープ（docs/05 §4.4.2）。サインインの照合だけが使う。
  withAuthLookup: ['apps/web/lib/auth/credentials.ts'],
  // 🔴 T-03-03: 行由来コンテキスト（docs/05 §4.4.2）。**未認証の HTTP 経路が触れる唯一の DB 入口**
  //    であり、呼び出し元が増えるほど「トークン照合で得た行以外を分離キーにする」実装が
  //    書けてしまう。docs/05 §4.4.2 ④は呼び出し元を Route Handler に限定すると書いているが、
  //    本リポジトリは T-03-01 以来「DB に触れるロジックは lib に置き、`app/**` からは呼ばない」
  //    形を採っている（結合テストがサーバを立てずに同じ経路を実行できるようにするため。
  //    `withAuthLookup` × `credentials.ts` と同じ）。ファイル数を 1 経路 1 ファイルに保つ点は同じ。
  withInvitationToken: ['apps/web/lib/invitations/service.ts'],
  withInvitationAccept: ['apps/web/lib/invitations/service.ts'],
  withPasswordResetIssue: ['apps/web/lib/auth/password-reset.ts'],
  withPasswordResetConfirm: ['apps/web/lib/auth/password-reset.ts'],
  // 認証の成否の記録（docs/05 §16.1）。サインイン / サインアウトと 2FA の失敗記録だけが使う。
  recordAuthAuditLog: [
    'apps/web/lib/auth/credentials.ts',
    'apps/web/lib/auth/two-factor.ts',
  ],
  // 🔴 T-03-02: `two_factor_credentials` に触れる経路（docs/05 §6.3 #2 / #3）。
  //    RLS の C7 SELF が本人の 1 行に閉じているが、呼び出し元も 1 ファイルに固定する
  //    （「2FA を無効化する API」が別の場所から生えるのを防ぐ）。
  readTwoFactorCredential: ['apps/web/lib/auth/two-factor.ts'],
  // 🔴 監査ログの自己参照カウント（試行スロットル）。ホスト文脈で読む唯一の経路であり、
  //    ここを増やすと「本人以外の監査ログを数える」実装が書けてしまう。
  readRecentTwoFactorFailures: ['apps/web/lib/auth/two-factor.ts'],
  startTwoFactorEnrollment: ['apps/web/lib/auth/two-factor.ts'],
  confirmTwoFactorEnrollment: ['apps/web/lib/auth/two-factor.ts'],
  consumeRecoveryCode: ['apps/web/lib/auth/two-factor.ts'],
  // 🔴 T-03-02: 秘匿値の暗号化（docs/05 §8.6）。暗号化・復号を行ってよい場所を固定する。
  //    T-03-07 で 2FA の判断ロジックを `two-factor-core.ts` に抽出したため、
  //    暗号化・復号もそこ 1 ファイルに集約された（主平面・管理平面のどちらも core を通る）。
  EncryptedString: ['apps/web/lib/auth/two-factor-core.ts'],
  // 🔴 鍵の注入は起動時の 1 箇所だけ（CLAUDE.md §11.1 / docs/05 §13.1）。
  //    🔴 T-07-11: **アプリごとに 1 箇所**である（web は `lib/db/bootstrap.ts`、worker は
  //    `src/runtime.ts`）。ワーカーは別プロセスであり、web の起動処理を通らない ——
  //    渡さないと `packages/db` が `process.env` を読む実装に戻すしかなくなる（`CLAUDE.md` §3.5）。
  configureTokenEncryption: ['apps/web/lib/db/bootstrap.ts', 'apps/worker/src/runtime.ts'],
  // 🔴 T-03-10: ジョブ文脈（docs/05 §9.2）。**`apps/web` から呼べてはならない** ——
  //    呼べると、HTTP 経路がリクエスト入力の `tenantId` で任意のテナントの文脈を作れる
  //    （`CLAUDE.md` §3.1 / `BR-03`）。許可先は `apps/worker` のジョブ実装だけである。
  //    docs/05 §9.2 の ⚠️「この関数を `apps/web` から呼べないよう制限する」の実装。
  systemTenantCtx: [
    'apps/worker/src/jobs/match-candidates.ts',
    'apps/worker/src/jobs/intake-parse.ts',
    'apps/worker/src/jobs/engineer-career-summary.ts',
    // ✅ 2026-12-03: 登録前の経歴から経歴サマリを作るジョブ（intake.parse と同じ形）。
    'apps/worker/src/jobs/intake-career-summary.ts',
    'apps/worker/src/jobs/usage-seat-snapshot.ts',
    // 🔴 T-04-03: 運用メールのジョブ（docs/05 §9.4）。どちらも payload の `tenantId` から
    //    ジョブ文脈を組み立てる。**`apps/web` 側には 1 つも無い**（下の it が固定する）。
    'apps/worker/src/jobs/account-mail.ts',
    'apps/worker/src/jobs/email-dispatch.ts',
    // 🔴 T-04-04: 送信ドメインのジョブと保留の復帰（docs/05 §8.3 / §9.4 / §9.9）。
    //    いずれも payload の `tenantId` からジョブ文脈を組み立てる（`apps/web` 側には無い）。
    'apps/worker/src/jobs/domain-provision.ts',
    'apps/worker/src/jobs/domain-verify.ts',
    'apps/worker/src/jobs/send-hold-release.ts',
    // 🔴 T-05-05: スキャン結果の適用と滞留の照会（docs/05 §8.5 / §9.6）。
    //    `scan.apply-result` はオブジェクトキーの `t/{tenantId}` からジョブ文脈を組み立てる
    //    （受信は HMAC 検証済みであり、キーはこちらが組み立てたものである。
    //    `packages/domain/src/storage/object-key.ts` の `tenantIdFromObjectKey` の 🔴）。
    'apps/worker/src/jobs/scan-apply-result.ts',
    'apps/worker/src/jobs/scan-poll.ts',
    // 🔴 T-07-03: `AiUsage` の記録器（docs/05 §7.3 / §7.11）。ロールジョブが実行中の
    //    `JobIdentity` を渡して組み立て、`AiUsageRecordInput.tenantId`（＝ ジョブ payload の
    //    `tenantId`）からジョブ文脈を作る。**ここが `apps/web` に生えないことが重要**であり、
    //    AI の実行単位はジョブである（`CLAUDE.md` §12.3 / docs/05 §9.3）。
    'apps/worker/src/ai/usage-recorder.ts',
    // 🔴 T-07-04: AI コスト上限のガード（docs/05 §7.6 / §7.12）。記録器と同じく
    //    ロールジョブが `JobIdentity` を渡して組み立て、予約の引数 `tenantId` から文脈を作る。
    //    🔴 **`costGuard` も DB を書く**（`usage_counters`）ため、起動時 1 回では組み立てられない
    //    （§7.11 ④ の「3 ポートは起動時 1 回」の読み替え。判断は §7.12 に記録）。
    'apps/worker/src/ai/cost-guard.ts',
    // 🔴 T-07-06: 品質ゲートのパイプライン（docs/05 §9.3 / §11）。payload の `tenantId` から
    //    ジョブ文脈を組み立て、`ReviewGate` の保存・提案の状態確定・`AuditLog` を同じ文脈で行う。
    //    🔴 **`apps/web` 側には 1 つも無い**（ゲートの実行単位はジョブである。`CLAUDE.md` §12.3）。
    'apps/worker/src/jobs/gate-run.ts',
    // 🔴 T-07-10: AI 上限で保留したゲートの自動復帰（docs/05 §9.3 / `F-027 AC-5`）。
    //    payload の `tenantId` からジョブ文脈を組み立て、**その文脈の RLS が走査の母集団を決める**
    //    （他テナントの保留行を 1 件も読まない）。ここも `apps/web` 側には無い。
    'apps/worker/src/jobs/gate-hold-release.ts',
    // 🔴 T-08-07: 提案依頼の期限切れ（docs/05 §9.5）。payload の `tenantId` からジョブ文脈を組み立て、
    //    **その文脈の RLS が母集団を決める**（他テナントの `REQUESTED` を 1 件も読まない）。`apps/web` 側には無い。
    'apps/worker/src/jobs/proposal-request-expire.ts',
    // 🔴 T-10-02: 計測の 4 本（docs/05 §9.8）。いずれも payload の `tenantId`（ファンアウトが確定させた値）から
    //    ジョブ文脈を組み立て、**その文脈の RLS が母集団を決める**（`ai_usage` / `usage_counters` /
    //    `tenant_monthly_costs` / `usage_measurement_findings` はすべて C2）。`apps/web` 側には無い。
    'apps/worker/src/jobs/usage-daily-rollup.ts',
    'apps/worker/src/jobs/usage-gap-check.ts',
    'apps/worker/src/jobs/usage-storage-reconcile.ts',
    'apps/worker/src/jobs/cost-monthly-rollup.ts',
    // 🔴 T-10-03: 上限に対する水準の評価・記録・通知（docs/02 `F-027`）。payload の `tenantId` からジョブ文脈を
    //    組み立て、**その文脈の RLS が母集団を決める**（`usage_counters` / `usage_limit_states` / `email_dispatches`）。
    //    AI の停止判定（`probeAiDailyCostLevel`）は `packages/db` の中で予約と同じ式を通り、金額は
    //    `apps/**` に出ない（`readAiDailyCost` / `probeAiCostHeadroom` の許可先は増えていない）。
    'apps/worker/src/jobs/usage-limit-check.ts',
    // 🔴 T-09-06: 提案の送信（docs/05 §10.2）。payload の `tenantId` からジョブ文脈を組み立て、①②③④⑥のすべてを
    //    その文脈で行う。**`apps/web` 側には 1 つも無い**（#43 は enqueue するだけ）。
    'apps/worker/src/jobs/send-proposal.ts',
    // 🔴 T-09-07: `SUBMITTING` 滞留の確定（docs/05 §10.6。毎 10 分）。payload の `tenantId` からジョブ文脈を組み立て、
    //    **その文脈の RLS が母集団を決める**（他テナントの `SUBMITTING` を 1 件も読まない）。外部を呼ばず `APPROVED` にも戻さない。
    'apps/worker/src/jobs/send-settle-unknown.ts',
    // 🔴 T-10-12: 削除予告（docs/05 §9.7。毎日 02:08 JST。母集団 `CLOSING`）。payload の `tenantId`（ファンアウトが確定させた値）
    //    からジョブ文脈を組み立て、**その文脈の RLS が母集団を決める**（`tenants` の自社 1 行 / `email_dispatches` / `memberships`）。
    //    メールを送らず `EmailDispatch` を予約して `email.dispatch` に積むだけ。`apps/web` 側には無い。
    'apps/worker/src/jobs/tenant-closing-notify.ts',
    // 🔴 T-10-09: 削除の走査 / 削除の実行 / 返却の生成（docs/05 §9.7 / §9.6）。いずれも payload の `tenantId`（ファンアウト /
    //    `tenant.purge-scan` / #77 が確定させた値）からジョブ文脈を組み立てる。`tenant.purge` は開始時に `readClosingNoticeDelivery`
    //    を再評価し（予告なしの削除を作らない）、`export.generate` は `withTenant` と同じ RLS で読む。`apps/web` 側には無い。
    'apps/worker/src/jobs/tenant-purge-scan.ts',
    'apps/worker/src/jobs/tenant-purge.ts',
    'apps/worker/src/jobs/export-generate.ts',
  ],
  // 🔴 T-10-09: 削除スコープ（`app.purge_scope = 'on'`）と `CLOSING → PURGED` の CAS を呼べるのは `packages/db` の 1 ファイル
  //    （`tenant-purge.ts`。`withPurgeScope` は export しない）であり、`apps/**` からは `applyPurgeSpec` / `completeTenantPurge` /
  //    `listPurgeObjectKeys` を **`apps/worker/src/jobs/tenant-purge.ts` だけ**が呼ぶ（HTTP 経路が削除を起動できない。
  //    `PURGED` は `system` の自動遷移。docs/02 章 5.4 遷移 7）。
  applyPurgeSpec: ['apps/worker/src/jobs/tenant-purge.ts'],
  completeTenantPurge: ['apps/worker/src/jobs/tenant-purge.ts'],
  listPurgeObjectKeys: ['apps/worker/src/jobs/tenant-purge.ts'],
  startTenantPurgeRun: ['apps/worker/src/jobs/tenant-purge.ts'],
  finishTenantPurgeRun: ['apps/worker/src/jobs/tenant-purge.ts'],
  // 🔴 T-10-09 レビュー: `countPurgePending` も削除スコープを開く export（結合テストの「再実行は 0 件」の確認用）。`apps/**` からは
  //    呼ばない —— 主平面が読むのは通常の RLS で数える `countVisiblePurgeTargets` だけ（取引先所有の行数をホストに見せない。`BR-06`）。
  countPurgePending: [],
  // 🔴 T-09-04: `APPROVED → SUBMITTING` の CAS（docs/05 §10.2 ③ / §11.5 手順 4）。**`SUBMITTING` に入れるのは
  //    送信ジョブだけ**（所有者 `SEND_JOB`。`CLAUDE.md` §4.2「`SUBMITTING` は片道」）であり、`apps/web` の HTTP 経路が
  //    これを呼べると「送信ジョブを経ずに送信中にする」実装が書ける（`SendAttempt` の INSERT と外部送信の 1 手順を
  //    迂回する）。引数の型も `SystemTenantCtx`（`apps/web` が組み立てられない）で二重に固定する。
  //    ⚠️ T-09-06 で `apps/worker/src/jobs/send-proposal.ts`（`send.proposal` の 1 ファイル）をここに足す。
  //    **`apps/web/**` には決して足さない**（下の it が独立に固定する）。
  castProposalToSubmitting: ['apps/worker/src/jobs/send-proposal.ts'], // ✅ T-09-06
  // 🔴 T-09-05: `SendAttempt` の予約と確定（docs/05 §10.2 ④⑥ / §10.6）。**予約 = `SendAttemptToken` の唯一の生成経路**であり、
  //    引数は `SystemTenantCtx`（`apps/web` が組み立てられない）。呼び出し元は送信ジョブの 1 入口（`runExternalSend`）に限る。
  //    ⚠️ T-09-06 で `apps/worker/src/jobs/send-proposal.ts`（`send.proposal` の 1 ファイル）をここに足す。
  //    **`apps/web/**` には決して足さない**（下の it が独立に固定する）。
  reserveSendAttempt: ['apps/worker/src/jobs/send-proposal.ts'], // ✅ T-09-06
  // 🔴 `settleSendAttempt` は `apps/**` からは呼ばない —— ⑥ の確定は `settleProposalSubmission`（`packages/db`）が
  //    `SendAttempt` と `Proposal` を**同じトランザクション**で確定させる（docs/05 §10.2 ⑥ / T-09-06 の決着）。
  settleSendAttempt: [],
  // 🔴 T-09-06: `send.proposal` が `proposals` を読む・保留する・確定する経路（`packages/db/src/proposal-send.ts`）。
  //    保留を書けるのは送信ジョブ（①②）と、`send.hold-release` の再保留（enqueue が failed 記録に阻まれたとき）と、
  //    #43 のドメイン未検証（`F-022 AC-7`）だけ。**`SUBMITTING` の確定（`settleProposalSubmission` /
  //    `failProposalSubmissionWithoutAttempt`）は送信ジョブの 1 ファイルだけ**である（所有者 `SEND_JOB`）。
  readProposalForSend: ['apps/worker/src/jobs/send-proposal.ts'],
  settleProposalSubmission: ['apps/worker/src/jobs/send-proposal.ts'],
  failProposalSubmissionWithoutAttempt: ['apps/worker/src/jobs/send-proposal.ts'],
  // 🔴 T-09-07: `SUBMITTING` 滞留の確定（docs/05 §10.6「T-09-07 の実装の決着」）。`SUBMITTING → SUBMIT_FAILED` の
  //    所有者 `SEND_JOB` の一部であり、呼ぶのは `send.settle-unknown` の 1 ファイルだけ。**`apps/web/**` には決して足さない**
  //    （HTTP 経路から「送信中を失敗にする」操作を作らない。運営者は read-only。`CLAUDE.md` §10.5）。
  settleStalledProposalSubmissions: ['apps/worker/src/jobs/send-settle-unknown.ts'],
  holdProposalSend: [
    'apps/web/lib/proposals/submit.ts',
    'apps/worker/src/jobs/send-proposal-holds.ts',
    'apps/worker/src/jobs/send-proposal.ts',
  ],
  clearProposalSendHold: ['apps/worker/src/jobs/send-proposal-holds.ts'],
  resolveProposalSendResumeOrigin: ['apps/worker/src/jobs/send-proposal-holds.ts'],
  listHeldProposalSends: ['apps/worker/src/jobs/send-hold-release.ts'],
  // 🔴 T-09-05: `attempt_seq` の採番（docs/05 §10.1 / §10.6「人間の明示操作でのみ増える」）。引数は `HumanTenantCtx`
  //    （`SystemTenantCtx` を渡せない）であり、呼び出し元は **`apps/web/**`（#43 / #44 / #60 / #61）だけ**。
  //    ⚠️ T-09-06 が `POST /api/proposals/{id}/submit` の実装ファイルを、T-09-08 が `resend` を足す。
  //    **`apps/worker/**` には決して足さない**（下の it が独立に固定する。ジョブは採番しない）。
  //    ✅ T-09-08: #44（`lib/proposals/resend.ts`）を足した。ドメイン判定 → 保留 / 監査 / enqueue の尾部は `submit.ts` の
  //    `enqueueProposalSend` を共有するため、`holdProposalSend` の許可先は増えていない。
  nextSendAttemptSeq: ['apps/web/lib/proposals/resend.ts', 'apps/web/lib/proposals/submit.ts'], // ✅ T-09-06（#43）/ T-09-08（#44）
  // 🔴 T-07-11: `scheduler_runs`（C0 SYSTEM_ONLY）を書く唯一の経路（docs/05 §4.4.2 / §9.1）。
  //    **`runScheduled()` だけ**であり、個々のジョブハンドラは `SchedulerRun` に触れない ——
  //    触れると「記録せずに走るジョブ」が書け、`A-005`（§16.5）の滞留検知が母集団を失う。
  claimSchedulerRun: ['apps/worker/src/scheduler.ts'],
  finishSchedulerRun: ['apps/worker/src/scheduler.ts'],
  // 🔴 T-07-11: テナント文脈を持たずに `tenants` を読む唯一の経路（docs/05 §9.1 /
  //    migration 20260915000000）。**ファンアウトの配線 1 箇所**に限る —— ここが増えると
  //    「全テナントを列挙する」コードがジョブ本体側にも書けるようになり、
  //    母集団の条件（`SANDBOX` / `ACTIVE`）が SQL 関数の外へ漏れる。
  listSchedulerFanoutTenants: ['apps/worker/src/runtime.ts'],
  // 🔴 T-08-03: 匿名共有（`CLAUDE.md` §3.1 経路 4）で**パートナー境界を越えて読む唯一の関数**
  //    （docs/05 §4.5 / `P-A-14`）。`app.shared_scope = 'on'` を立てられるのもこれだけである。
  //    ✅ T-08-05: 唯一の呼び出し元は候補一覧（`#30` / `#15?projectId=`）の 1 ファイルである。
  //    `listSharedEngineers()` の直後に**同じトランザクションで** `replaceAnonymousCandidates` を呼び、
  //    `MatchCandidate` を案件全体で置き換えている（docs/05 §4.5「`MatchCandidate` の生成・更新以外から
  //    呼べない」の条件を満たす。Phase 1 に `match.build` は無く、この読み取りが唯一の生成経路）。
  //    ⚠️ 足すときは「そのファイルが `MatchCandidate` の生成・再確認をしているか」を必ず見る。
  //    同時に `eslint.config.mjs` の `SHARED_CANDIDATE_CALLER_FILES` にも足す（二重で固定）。
  //    ✅ T-08-06: 2 つ目 = 提案依頼の発行（`#31`。docs/05 §4.5「T-08-06 の決着」）。`MatchCandidate` から
  //    `candidateRef` を逆引きし（`listAnonymousCandidateEngineerIds`）、`issueProposalRequest` が共有ポリシー
  //    越しに「いま共有中か」を再確認する ＝ 上の条件（生成・再確認）を満たす。
  withSharedCandidateScope: [
    'apps/web/lib/candidates/list.ts',
    'apps/web/lib/proposal-requests/service.ts',
  ],
  // 🔴 T-08-03: 案件が見つからないときの写像（404）。この型を握る場所が増えることは、
  //    共有スコープを開く場所が増えたことと同義である —— 上と同じファイル集合に固定する。
  SharedCandidateProjectNotFoundError: [
    'apps/web/lib/candidates/list.ts',
    'apps/web/lib/proposal-requests/service.ts',
  ],
  // 🔴 T-03-10: `usage_counters` を書く唯一の経路（docs/05 §7.6 / §9.8）。
  //    ここを増やすと「計測を迂回した書き込み」が生まれ、原価と請求根拠が説明できなくなる。
  snapshotSeatCount: ['apps/worker/src/jobs/usage-seat-snapshot.ts'],
  incrementUsageCounter: [],
  // 🔴 T-07-04: AI の 1 日コスト上限（docs/05 §7.6 / §7.12 / `F-027`）。
  //    予約と補正の呼び出し元をアダプタ 1 本に固定する。理由は 2 つ:
  //      ① 🔴 **`settleAiCost` は冪等ではない**（呼んだ回数だけ実コストが積まれる）。
  //         呼べる場所が増えると、二重補正で原価と上限判定の両方が狂う
  //      ② 🔴 「予約せずに LLM を呼ぶ」経路を数えられる状態に保つ（予約は `runRole` の
  //         手順 3 の中だけで起きる。`tests/static/ai-single-path.test.ts` と対になる）
  reserveAiCost: ['apps/worker/src/ai/cost-guard.ts'],
  settleAiCost: ['apps/worker/src/ai/cost-guard.ts'],
  // 🔴 停止判定の読み取り側。**T-07-10 の後も `apps/**` では 0 件のままである** ——
  //    `gate.hold-release` は `probeAiCostHeadroom`（`packages/db`）を通して読む。
  //    金額（USD）を `apps/**` に持ち出さないことが `F-027 AC-6` の担保であり、
  //    ここが 0 件であることそのものがその証拠である。残量表示（SP-10）も同じ扱いにすること。
  readAiDailyCost: [],
  // 🔴 T-07-10: 上限の余地の判定（**書き込まない**空撃ち。docs/05 §7.6 / §9.3）。
  //    呼んでよいのは保留の自動復帰だけである —— ここを増やすと「予約せずに余地だけ見て
  //    LLM を呼ぶ」経路（判定と確保の間に窓が開く実装）が書けるようになる。
  probeAiCostHeadroom: ['apps/worker/src/jobs/gate-hold-release.ts'],
  // 🔴 T-05-04: ストレージ計測（docs/05 §8.7 / §14.2 / docs/03 §4.5）。
  //    `UsageCounter(STORAGE_BYTES)` を読む・動かす経路をファイル単位で固定する ——
  //    増えると「上限を見ずに署名を出す」経路や「CAS を経ずに足し引きする」経路が生まれ、
  //    停止判定と月末原価の根拠がどちらも説明できなくなる。
  //    🔴 T-05-06 で 3 関数とも `lib/skill-sheets/service.ts` の 1 ファイルに集まった:
  //      - `readStorageBytesUsed` … #18（署名を出す前の上限判定）
  //      - `accountSkillSheetStorage` … #19（アップロードの確定。`head()` の実サイズで加算）
  //      - `releaseSkillSheetStorage` … 版の削除（🔴 **S3 の削除に成功した後**にだけ呼ぶ）
  //    ⚠️ 保持期間の削除ジョブ（`retention.delete`。SP-16）が同じ減算を使うときは、
  //       `apps/worker/src/jobs/retention-delete.ts` をここに足す（順序 ①S3 → ②減算 → ③行 を
  //       ジョブ側でも守ること）。**「どこからでも足し引きできる」状態にしない。**
  // ✅ 2026-10-27（チャットのファイル）: #51p の上限判定（`lib/chat/attachments.ts`）と、#51 の直列化・上限の再判定・加算
  //    （`lib/chat/service.ts`。1 トランザクション）。
  //    減算は解約の削除（`packages/db/src/tenant-purge.ts` の内部）だけで、`apps/**` からは呼べない。
  readStorageBytesUsed: ['apps/web/lib/skill-sheets/service.ts', 'apps/web/lib/chat/attachments.ts'],
  accountSkillSheetStorage: ['apps/web/lib/skill-sheets/service.ts'],
  lockTenantStorageForChatSend: ['apps/web/lib/chat/service.ts'],
  accountChatAttachmentStorageInSend: ['apps/web/lib/chat/service.ts'],
  // ✅ 2026-10-27（決定 A）: 本人の発言の削除で添付と計上を外す（論理削除と同じトランザクション）。
  releaseChatAttachmentOnDelete: ['apps/web/lib/chat/service.ts'],
  // ✅ 2026-10-27: 放置されたチャットの添付の片付け（`usage.storage-reconcile`）だけが「キーを指す発言があるか」を引く。
  listChatAttachmentKeysInUse: ['apps/worker/src/jobs/usage-storage-reconcile.ts'],
  releaseSkillSheetStorage: ['apps/web/lib/skill-sheets/service.ts'],
  // 🔴 T-05-07: ダウンロード用の署名（docs/05 §14.2 / §16.1 / K-7）。
  //    **`ObjectStore.presignGet` を呼んでよいのは `lib/storage/download.ts` だけ**である ——
  //    あの関数だけが「①`CLEAN` である ②`AuditLog` が commit されている」を満たしてから署名する。
  //    ここが増えると、**記録の無いダウンロード URL** を出す経路がその数だけ生まれ、
  //    `BR-28`（欠落 0 件）が「レビューで気をつける」に退化する。
  //    ⚠️ 契約書（#82。SP-17）・返却データ（#78。SP-18）も**同じ関数**を通すこと。
  //       それらのサービス層は `issueDownloadUrl` の側に足す（`presignGet` の側ではない）。
  presignGet: ['apps/web/lib/storage/download.ts'],
  issueDownloadUrl: [
    'apps/web/lib/skill-sheets/service.ts',
    'apps/web/lib/storage/download.ts',
    // 🔴 T-10-09: 返却データ（#78）。**同じ関数**を通す（監査の commit 後にしか署名しない順序を返却だけ別に書かない）。
    'apps/web/lib/data-exports/service.ts',
    // ✅ 2026-10-27: チャットの添付（社内だけの部屋。docs/05 §6.5 #51q）。**同じ関数**を通す（CLEAN の判定と監査の commit 後の署名を写さない）。
    'apps/web/lib/chat/attachments.ts',
  ],

  // --- 🔴 T-04-03: 運用メールと Webhook 受信（docs/05 §8.5 / §9.4）--------------------------
  // 🔴 `EmailDispatch` を作る経路を 1 ファイルに固定する。増えると `dedupeKey` の組み立てが
  //    分散し、「再試行しても 1 通」の根拠（`UNIQUE`）を迂回する INSERT が書けてしまう。
  // 🔴 T-05-08: 隔離の周知（`F-011` 処理④）も `EmailDispatch` を作る。**2 ファイル目**であり、
  //    ここを増やすたびに「`dedupeKey` の組み立てが分散していないか」を見直すこと。
  // 🔴 T-10-03: 上限接近・到達の通知（`F-027` 処理④）も `EmailDispatch` を作る。**3 ファイル目**。
  //    `dedupeKey` は `emailDispatchDedupeKey`（1 実装）で組み立て、`targetId` に暦日を含める（1 日 1 回）。
  reserveEmailDispatch: [
    'apps/worker/src/jobs/account-mail.ts',
    'apps/worker/src/jobs/scan-quarantine-notice.ts',
    'apps/worker/src/jobs/usage-limit-notice.ts',
    // 🔴 T-10-12: 削除予告（docs/05 §9.7）。`dedupeKey` に段と暦日を含めて予約し `email.dispatch` に積む（送らない）。
    'apps/worker/src/jobs/tenant-closing-notify.ts',
  ],
  readEmailDispatch: ['apps/worker/src/jobs/email-dispatch.ts'],
  // 🔴 送信の 1 手順（判定 → 予約 → 送信 → CAS）は `email-send.ts` の 1 箇所だけが持つ。
  //    `email.dispatch` と `account.mail` で順序を書き分けると、片方だけ保留や上限が緩む。
  // ✅ T-09-06: `send.proposal` の ①-e（判定）と CAS 直前の原子的な予約、`send.hold-release` の `RATE_LIMIT` の解消判定。
  readEmailDailyCount: [
    'apps/worker/src/jobs/email-send.ts',
    'apps/worker/src/jobs/send-hold-release.ts',
    'apps/worker/src/jobs/send-proposal.ts',
  ],
  reserveEmailDailyQuota: ['apps/worker/src/jobs/email-send.ts', 'apps/worker/src/jobs/send-proposal.ts'],
  holdEmailDispatch: ['apps/worker/src/jobs/email-send.ts'],
  suppressEmailDispatch: ['apps/worker/src/jobs/email-send.ts'],
  failEmailDispatch: ['apps/worker/src/jobs/email-send.ts'],
  markEmailDispatchSent: ['apps/worker/src/jobs/email-send.ts'],
  markEmailDispatchMocked: ['apps/worker/src/jobs/email-send.ts'],
  // 🔴 `DispatchToken` を作れる場所（docs/05 §10.2 / `packages/connectors/src/types.ts`）。
  //    予約（`reserveEmailDispatch`）の結果からしか作らない ——
  //    ここが増えると「行が無いのに送れるトークン」を組み立てられる。
  dispatchTokenFor: ['apps/worker/src/jobs/email-send.ts'],
  // --- 🔴 T-04-05: 送信元ドメインの判定と、保留からのトークン再発行 -----------------------
  // 🔴 「取引先へ届く送信の送信元が引けるか」を決める関数（docs/05 §8.3 / `BR-51`）。
  //    呼び出し元を固定するのは、**共通ドメインへフォールバックする分岐**が
  //    どこかに生えていないことを数えられる状態に保つためである。
  //    `apps/web` 側は `listSendingDomains`（#71 と同じ経路）を通るため、ここには現れない。
  resolveVerifiedSendingDomain: [
    'apps/worker/src/jobs/email-send.ts',
    'apps/worker/src/jobs/send-hold-release.ts',
    // ✅ T-09-06: `send.proposal` の ①-d（未検証なら `DOMAIN_UNVERIFIED` の保留。共通ドメインへ倒さない）。
    'apps/worker/src/jobs/send-proposal.ts',
  ],
  // 🔴 `Invitation.tokenHash` を書き換えられる唯一の場所（docs/05 §8.3 の復帰手順）。
  //    ここが増えると「保留を経ずにトークンだけ差し替える」経路が生まれ、
  //    有効なリンクが 2 本存在しうる（`F-002` の「1 回限りの受諾」が実質的に破れる）。
  reissueHeldInvitationToken: ['apps/worker/src/jobs/account-mail-reissue.ts'],
  closeHeldEmailDispatch: ['apps/worker/src/jobs/account-mail-reissue.ts'],
  // 🔴 平文トークンを生成できる場所（`CLAUDE.md` §3.4）。発行（`apps/web`）と
  //    再発行（`apps/worker`）の 2 つだけであり、**ハッシュ関数は 1 実装**である
  //    （ずれると再発行されたリンクが黙って死ぬ）。
  generateSecretToken: [
    'apps/web/lib/auth/tokens.ts',
    'apps/worker/src/jobs/account-mail-reissue.ts',
  ],
  hashSecretToken: [
    'apps/web/lib/auth/tokens.ts',
    'apps/worker/src/jobs/account-mail-reissue.ts',
  ],
  // 🔴 Webhook 受信は「検証 → INSERT → 200 → enqueue」の 1 経路だけ（docs/05 §8.5）。
  //    プロバイダごとに 1 ファイル（`ses.ts` / `guardduty.ts`）であり、手順は書き分けない。
  recordWebhookDelivery: ['apps/web/lib/webhooks/guardduty.ts', 'apps/web/lib/webhooks/ses.ts'],
  readWebhookDelivery: [
    'apps/worker/src/jobs/scan-apply-result.ts',
    'apps/worker/src/jobs/webhook-process.ts',
  ],
  markWebhookDeliveryProcessed: [
    'apps/worker/src/jobs/scan-apply-result.ts',
    'apps/worker/src/jobs/webhook-process.ts',
  ],
  markWebhookDeliveryFailed: [
    'apps/web/lib/webhooks/guardduty.ts',
    'apps/web/lib/webhooks/ses.ts',
    'apps/worker/src/jobs/scan-apply-result.ts',
    'apps/worker/src/jobs/webhook-process.ts',
  ],
  recordEmailEvent: ['apps/worker/src/jobs/webhook-process.ts'],
  // 🔴 T-05-05: スキャン結果の記録と適用（docs/05 §8.5 / §9.6 / `BR-26`）。
  //    ここを増やすと「単調性（`CLEAN` へ戻さない）を経ない状態更新」が生まれ、
  //    感染ファイルが共有可能に戻る経路ができる。**Webhook 経路と保険の 2 つだけ**である。
  applyFileScanResult: [
    'apps/worker/src/jobs/scan-apply-result.ts',
    'apps/worker/src/jobs/scan-poll.ts',
  ],
  listStalledScanTargets: ['apps/worker/src/jobs/scan-poll.ts'],
  // 🔴 T-05-08: 隔離の周知先（所有側 = 分類 1 / 2）の引き当て（`F-011` 処理④）。
  //    ここを増やすと「所有側を自分で組み立てて送る」経路が生まれ、`sandbox` で
  //    取引先の担当者へ実メールが飛ぶ事故（`CLAUDE.md` §11.1）の入口になる。
  readScanQuarantineNotice: ['apps/worker/src/jobs/scan-quarantine-notice.ts'],
  // 🔴 T-03-10: `PLATFORM_OWNER` 専用操作のゲート（`CLAUDE.md` §10.1 / `BR-44`）。
  //    ロール判定を各ルートに散らさない（散らすと 1 本だけ緩む）。
  requirePlatformOwner: ['apps/web/lib/auth/platform-session.ts'],
  // 🔴 T-04-02: メール送信の単一経路の宛先分類（docs/05 §8.2）。呼び出し元を固定するのは
  //    「分類を導く場所」を数えられる状態に保つためである。ここが散ると、どこかで
  //    `resolveRecipientClass` を通さずに分類を組み立てる実装（= 自己申告）が紛れ込む。
  //    T-04-03 以降で送信経路が増えたら、その 1 ファイルをここに追記する。
  //    ✅ T-09-06: `send.proposal` の ⑤（提案先 = テナント外の宛先。`subject = null` / `fallback = 'CLIENT'`）。
  resolveRecipientClass: ['apps/web/lib/invitations/service.ts', 'apps/worker/src/jobs/send-proposal.ts'],
  // 🔴 分類外（運営者宛）を名乗れる場所は `apps/**` に 1 つも無い（`@ses/db/platform` にしか
  //    export されておらず、テナント側のコードからは import 経路そのものが無い）。
  platformRecipientClass: [],

  // --- 🔴 T-03-07: 管理平面（運営者認証。`F-055` / `BR-36`）------------------------------
  // 主平面と**同じ規律**を管理平面にも適用する。運営者の資格情報・2FA・監査ログに触れる経路が
  // ファイル単位で固定されていないと、「運営者の 2FA を無効化する API」が別の場所から生える。
  configurePlatformWriteDb: ['apps/web/lib/db/bootstrap.ts'],
  // 🔴 T-03-08: 管理平面の読み取り専用プール（`app_platform`）。初期化は起動時の 1 箇所だけ。
  configurePlatformReadDb: ['apps/web/lib/db/bootstrap.ts'],
  // 🔴 T-03-08: **`apps/**` から `withPlatform*` を 1 箇所も呼ばない**（期待値が空配列）。
  //    分離バイパスの呼び出しは `packages/db/src/platform/queries/*.ts`（画面と 1 対 1 の
  //    専用クエリ関数。docs/05 §5.2「汎用エスケープハッチを作らない担保」）に閉じる。
  //    ESLint（`@ses/db/platform` の import 制限）と合わせて二重に固定する
  //    —— lint はゾーン設定の書き換えで緩みうるが、この走査は「実際に書かれているか」を見る。
  withPlatformRead: [],
  withPlatformWrite: [],
  // 🔴 T-10-06: 合成データ投入の特権接続（`@ses/db/seed`。任意 URL で生 `PrismaClient` を開き RLS を素通りする。
  //    docs/05 §13.6「T-10-06 の実装の決着」）。呼び出し元をファイル単位で固定するのは、`withPlatformWrite` の
  //    7 ドメインの外にあるこの経路が増えると「特権接続をどこからでも開ける」実装が書けてしまうため。
  runSeed: ['apps/web/app/api/admin/demo/_lib/service.ts'],
  // ✅ T-10-07: `reset`（`POST /api/admin/demo/reset`）の実体も**同じ 1 ファイル**に置く。対象は `demo` プリセットの `tenantIds` に
  //    閉じた削除（`deleteTenantData`）であり、任意の `tenantId` を受ける API ではない。2 ファイル目を足すことは
  //    「特権接続で消す経路が増える」ことと同義。
  runSeedReset: ['apps/web/app/api/admin/demo/_lib/service.ts'],
  // 🔴 T-10-06: `runSeed` に渡す接続文字列（`SEED_DATABASE_URL`）の唯一の取り出し口。定義ファイル自身にも
  //    識別子が現れるため、呼び出し元（ルート）と合わせて 3 ファイルになる（✅ T-10-07 で `reset` のルートを追加）。
  demoSeedRuntime: [
    'apps/web/app/api/admin/demo/reset/route.ts',
    'apps/web/app/api/admin/demo/seed/route.ts',
    'apps/web/lib/db/bootstrap.ts',
  ],
  // 🔴 T-09-13: ゲート実行文脈からパートナー台帳を 1 人分だけ読む限定経路（docs/05 §11.14 ⑤-5 / §17.2 #31）。
  //    **`apps/**` から 1 箇所も呼ばない**（期待値が空配列）。呼び出し元は `packages/db/src/gate-target.ts` の
  //    `loadProposalGateInput` だけであり、`@ses/db` のバレルにも載っていない
  //    （`tests/static/gate-engineer-facts-single-path.test.ts` が `packages/**` 側を固定する）。
  readGateEngineerFacts: [],
  withPlatformAuthLookup: ['apps/web/lib/auth/platform-credentials.ts'],
  loadPlatformUserFacts: ['apps/web/lib/auth/platform-context.ts'],
  resolvePlatformCtx: ['apps/web/lib/auth/platform-context.ts'],
  recordPlatformAuditLog: [
    'apps/web/lib/auth/platform-credentials.ts',
    'apps/web/lib/auth/platform-two-factor.ts',
  ],
  readPlatformTwoFactorCredential: ['apps/web/lib/auth/platform-two-factor.ts'],
  readRecentPlatformTwoFactorFailures: ['apps/web/lib/auth/platform-two-factor.ts'],
  startPlatformTwoFactorEnrollment: ['apps/web/lib/auth/platform-two-factor.ts'],
  confirmPlatformTwoFactorEnrollment: ['apps/web/lib/auth/platform-two-factor.ts'],
  consumePlatformRecoveryCode: ['apps/web/lib/auth/platform-two-factor.ts'],
};

describe('認証コンテキストを組み立てられる場所を固定する（CLAUDE.md §3.1 / F-003 AC-1）', () => {
  it('対照: apps/** に走査対象のソースが存在する（このテスト自体が空振りしていない）', () => {
    expect(appSourceFiles.length).toBeGreaterThan(0);
  });

  it('対照: テストファイルの除外が走査対象を消し去っていない（除外は一部にとどまる）', () => {
    expect(allAppFiles.length).toBeGreaterThan(appSourceFiles.length);
    expect(appSourceFiles.length / allAppFiles.length).toBeGreaterThan(0.5);
  });

  it.each(Object.entries(ALLOWED_CALLERS))(
    '%s を参照するのは許可された場所だけである',
    (identifier, allowed) => {
      expect(filesMentioning(identifier)).toEqual([...allowed].sort());
    },
  );

  it('🔴 apps/web/** に systemTenantCtx の参照が無い（docs/05 §9.2 の ⚠️）', () => {
    const webFiles = filesMentioning('systemTenantCtx').filter((file) =>
      file.startsWith('apps/web/'),
    );
    expect(webFiles).toEqual([]);
  });

  it('🔴 apps/web/** に castProposalToSubmitting の参照が無い（T-09-04。SUBMITTING に入れるのは送信ジョブだけ。docs/05 §10.2 ③）', () => {
    // 🔴 `ALLOWED_CALLERS` の許可リストとは独立に固定する —— T-09-06 が `apps/worker/**` を足しても、この it は
    //    `apps/web/**` が 0 件であることを見続ける（許可リストの編集で緩められない）。
    const webFiles = filesMentioning('castProposalToSubmitting').filter((file) =>
      file.startsWith('apps/web/'),
    );
    expect(webFiles).toEqual([]);
  });

  it('🔴 apps/web/** に reserveSendAttempt / settleSendAttempt の参照が無い（T-09-05。SendAttempt を書くのは送信ジョブだけ。docs/05 §10.2 ④⑥）', () => {
    // 🔴 `ALLOWED_CALLERS` とは独立に固定する —— T-09-06 が `apps/worker/**` を足しても、この it は `apps/web/**` が
    //    0 件であることを見続ける（HTTP 経路が `SendAttemptToken` を手にする = 予約を経て外部送信できる、を作らない）。
    for (const identifier of ['reserveSendAttempt', 'settleSendAttempt']) {
      const webFiles = filesMentioning(identifier).filter((file) => file.startsWith('apps/web/'));
      expect(webFiles, identifier).toEqual([]);
    }
  });

  it('🔴 apps/worker/** に nextSendAttemptSeq の参照が無い（T-09-05。attempt_seq は人間の明示操作でのみ増える。docs/05 §10.6）', () => {
    // 🔴 ジョブが採番できると「確定済みの試行の後にジョブが再実行されただけで新しいキー = もう 1 通」が生まれる。
    const workerFiles = filesMentioning('nextSendAttemptSeq').filter((file) => file.startsWith('apps/worker/'));
    expect(workerFiles).toEqual([]);
  });

  it('🔴 apps/worker/** に resolveTenantCtx の参照が無い（docs/05 §17.2 #20 ①）', () => {
    const workerFiles = filesMentioning('resolveTenantCtx').filter((file) =>
      file.startsWith('apps/worker/'),
    );
    expect(workerFiles).toEqual([]);
  });

  it('🔴 apps/web/app/** （ルート・ページ）が resolveTenantCtx を直接呼ばない', () => {
    const routeFiles = filesMentioning('resolveTenantCtx').filter((file) =>
      file.startsWith('apps/web/app/'),
    );
    expect(routeFiles).toEqual([]);
  });

  it('🔴 apps/web/app/** （ルート・ページ）が resolvePlatformCtx を直接呼ばない（T-03-07）', () => {
    const routeFiles = filesMentioning('resolvePlatformCtx').filter((file) =>
      file.startsWith('apps/web/app/'),
    );
    expect(routeFiles).toEqual([]);
  });
});

/**
 * 🔴 T-03-07 / `F-055 AC-2`「テナント利用者の認証情報で `/admin` に到達できず、逆も成立しない」。
 *    実行時の担保（別 Cookie 名 / 別署名鍵 / 別インスタンス / 別 DB ロール）は
 *    `tests/isolation/platform-auth.test.ts` が実証する。ここでは**構造**を固定する ——
 *    2 平面のルートが互いの認証入口を 1 つも参照していないこと。
 *    参照が生まれた時点で「片方のセッションでもう片方に入れる」実装が書けるようになる。
 */
describe('主平面と管理平面のルートが互いの認証入口を参照しない（F-055 AC-2 / BR-36）', () => {
  /** 主平面の認証入口（`app/(main)/**` と `app/api/(main)/**` だけが使ってよい）。 */
  const MAIN_PLANE_ENTRYPOINTS = [
    'currentClaims',
    'requireTenantCtx',
    'resolveTenantCtxOutcome',
    'markTwoFactorVerified',
    'signInWithCredentials',
  ];

  /** 管理平面の認証入口（`app/admin/**` と `app/api/admin/**` だけが使ってよい）。 */
  const PLATFORM_PLANE_ENTRYPOINTS = [
    'currentPlatformClaims',
    'requirePlatformCtx',
    'resolvePlatformCtxOutcome',
    'markPlatformTwoFactorVerified',
    'signInPlatformWithCredentials',
  ];

  function routeFilesUnder(prefixes: readonly string[], identifier: string): string[] {
    return filesMentioning(identifier).filter(
      (file) => file.startsWith('apps/web/app/') && prefixes.some((p) => file.startsWith(p)),
    );
  }

  it('対照: 管理平面のルートは管理平面の入口を実際に使っている（空振り防止）', () => {
    const used = PLATFORM_PLANE_ENTRYPOINTS.filter(
      (id) => routeFilesUnder(['apps/web/app/admin/', 'apps/web/app/api/admin/'], id).length > 0,
    );
    expect(used.length).toBeGreaterThan(0);
  });

  it.each(MAIN_PLANE_ENTRYPOINTS)(
    '🔴 管理平面のルートが主平面の入口 %s を参照しない',
    (identifier) => {
      expect(
        routeFilesUnder(['apps/web/app/admin/', 'apps/web/app/api/admin/'], identifier),
      ).toEqual([]);
    },
  );

  it.each(PLATFORM_PLANE_ENTRYPOINTS)(
    '🔴 主平面のルートが管理平面の入口 %s を参照しない',
    (identifier) => {
      expect(
        routeFilesUnder(['apps/web/app/(main)/', 'apps/web/app/api/(main)/'], identifier),
      ).toEqual([]);
    },
  );
});

/**
 * 🔴 docs/03 §4.9 のリスク回避策:「Auth.js v5 は API が変わりうる。**認証のラッパを
 *    `apps/web/lib/auth` の 1 箇所に閉じ、ページ・API から Auth.js の型を直接参照しない**」。
 *    これを規約文ではなく検査にする。
 */
function filesImporting(moduleName: string): string[] {
  const pattern = new RegExp(
    `(?:from|import|require)\\s*\\(?\\s*['"]${moduleName}(?:/[^'"]*)?['"]`,
  );
  return appSourceFiles
    .filter((file) => pattern.test(stripComments(readFileSync(file, 'utf8'))))
    .map(toRepoRelative)
    .sort();
}

describe('Auth.js（next-auth）の参照を apps/web/lib/auth/** に閉じる（docs/03 §4.9）', () => {
  it('next-auth を import しているのは lib/auth/** だけである', () => {
    const importers = filesImporting('next-auth');
    expect(importers.length).toBeGreaterThan(0); // 空振り防止
    for (const file of importers) {
      expect(file.startsWith('apps/web/lib/auth/')).toBe(true);
    }
  });

  it('@auth/core を直接 import しているファイルが無い（next-auth 越しにのみ使う）', () => {
    expect(filesImporting('@auth/core')).toEqual([]);
  });
});
