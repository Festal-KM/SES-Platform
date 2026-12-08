// packages/connectors/src/queues.ts
// 🔴 キュー定義は**このファイル 1 箇所**に閉じる（docs/05 §9.1 / CLAUDE.md §3.4）。
//
// 🔴 **キューの抽象化レイヤを作らない。** ここにあるのは「名前」と「既定ジョブオプション」の
//    素のデータだけであり、`attempts` の値がソース上にリテラルとして見えていることそのものが
//    「自動リトライを禁止できている」ことの根拠である（`docs/03` program-design 申し送り 7）。
//    ラッパで包むと、その根拠がコードから読めなくなり、静的テストも書けなくなる。
//
// 🔴 BullMQ の `Queue` / `Worker` の実体配線はここに書かない（**SP-07** で
//    `apps/worker` が `QUEUE_DEFINITIONS` を読み `new Queue(def.name, { defaultJobOptions: def.defaultJobOptions })`
//    と `new Worker(..., { settings: { backoffStrategy: steppedBackoffDelayMs } })` を行う）。
//    `packages/connectors` が BullMQ に依存しないことで、キュー**定義**は
//    Redis が無くてもユニットテスト・静的テストで検査できる。
//
// なぜ `attempts: 1` が絶対なのか（CLAUDE.md §3.4 / §4.2 / §7）:
//   外部への到達が確定した後の再試行は、取引先への二重送信そのものである。
//   `SUBMITTING` / `SENDING` は片道であり、失敗からの復帰は**人間の明示操作のみ**。

/** BullMQ の `BackoffOptions` と構造的に一致する最小の形（内部ジョブ専用）。 */
export type BackoffOptions =
  | {
      readonly type: 'fixed' | 'exponential';
      readonly delay: number;
    }
  /**
   * 🔴 T-04-03: BullMQ の**カスタム戦略**（`settings.backoffStrategy`）で表現する段階的な待ち時間。
   *
   * docs/05 §9.4 は `email.dispatch` のバックオフを **5s / 30s** と定めるが、これは BullMQ の
   * 組み込み戦略では表現できない（`fixed` は毎回同じ、`exponential` は `delay * 2^(n-1)` なので
   * 5s の次は 10s になる）。組み込みで近似して docs と食い違わせるのではなく、
   * **遅延の表を定義として持ち**、`steppedBackoffDelayMs()` を worker が
   * `settings.backoffStrategy` に渡す（キューの実体化と同じく SP-07 の配線）。
   */
  | {
      readonly type: 'stepped';
      /** 1 回目の再試行・2 回目の再試行 … の待ち時間（ミリ秒）。 */
      readonly delaysMs: readonly [number, ...number[]];
    };

/**
 * `stepped` バックオフの待ち時間を返す純粋関数（BullMQ の `backoffStrategy` の中身）。
 *
 * @param attemptsMade BullMQ が渡す「これまでに試した回数」（1 回目の失敗後は 1）。
 * 🔴 表を超えた回数を要求されたら**最後の値**を返す（0 や `undefined` を返すと即時再試行になる）。
 */
export function steppedBackoffDelayMs(
  attemptsMade: number,
  delaysMs: readonly [number, ...number[]],
): number {
  const index = Math.max(0, Math.min(attemptsMade - 1, delaysMs.length - 1));
  return delaysMs[index] ?? delaysMs[delaysMs.length - 1] ?? 0;
}

/**
 * 🔴 送信系キューの既定ジョブオプション。**`attempts` はリテラル `1` 固定**。
 *    `attempts: 2` を書くとコンパイルエラーになる（`packages/connectors/src/queues.test.ts` の型テスト）。
 * 🔴 `backoff` は「あってはならない」ことを `undefined` 型で表す（再試行しないのだから
 *    バックオフの設定自体が意味を持たない。設定できると「再試行する気がある」ように読める）。
 * 🔴 T-09-06: **`removeOnComplete` はリテラル `true` で必須**（docs/05 §9.4 / §10.4 の決着）。
 *    送信系キューは `jobId = '{queue}.{entityId}.{attemptSeq}'` を冪等キーに使う。BullMQ は同じ `jobId` が
 *    completed セットに残っている間 `add` を無視するため、保留（`sendHoldReasonKey`）で**正常終了**した記録が
 *    残ると `send.hold-release` の「同じ `attemptSeq` で再 enqueue」（§10.4）が**静かに捨てられる**
 *    （`gate.run` が `removeOnComplete: true` を要るのと同型。§9.1）。任意項目にすると抜けても落ちないので、
 *    型で要求する。`removeOnFail` は付けない（failed は §16.5 の失敗ジョブ数の根拠）。
 */
export type ExternalSendQueueOptions = { attempts: 1; backoff?: undefined; removeOnComplete: true };

/**
 * 内部ジョブ（状態遷移・集計・保留の復帰・Webhook 処理など）の既定ジョブオプション。
 * 🔴 上限は 3。すべて「未処理条件」または一意制約で冪等であることが前提（docs/05 §9.10）。
 */
export type InternalQueueOptions = {
  attempts: 1 | 2 | 3;
  backoff?: BackoffOptions;
  /**
   * 🔴 `jobId` を冪等キーに使い同 ID で再 enqueue するキュー（`gate.run`）は `true` にする
   *    （docs/05 §9.1。completed が残ると再 enqueue が静かに捨てられる）。
   */
  removeOnComplete?: boolean;
};

/**
 * 🔴 外部への到達が確定しうる送信ジョブ。**この 3 本だけが `attempts: 1` の対象**である
 *    （docs/05 §9.10「不可」の行）。
 */
export const EXTERNAL_SEND_JOB_NAMES = ['send.proposal', 'send.interview-invite', 'send.contract'] as const;

export type ExternalSendJobName = (typeof EXTERNAL_SEND_JOB_NAMES)[number];

/**
 * 内部ジョブの名前。
 *
 * 🔴 `send.hold-release` は `send.` 接頭辞を持つが**外部送信ではない**（保留を再判定して
 *    他のジョブを再 enqueue するだけで、自分では外部 API を呼ばない）。したがって `attempts: 3` でよい。
 *    ⚠️ 「名前が `send.` で始まるか」で自動リトライの可否を決めてはならない。可否は
 *    `EXTERNAL_SEND_JOB_NAMES` に載っているかで決まる。静的テスト
 *    （`tests/static/queue-attempts.test.ts`）が、`send.` 接頭辞を持つ内部ジョブの集合を
 *    スナップショットで固定しており、ここに新しい `send.*` を足すと必ず落ちる。
 */
export const INTERNAL_JOB_NAMES = [
  'send.hold-release',
  // 🔴 T-09-07（docs/05 §10.6「T-09-07 の実装の決着」）。`SUBMITTING` のまま閾値を超えて確定していない提案を
  //    `SendAttempt.UNKNOWN` + `SUBMIT_FAILED` に**確定させるだけ**のジョブ（毎 10 分）。**外部 API を呼ばず、
  //    `APPROVED` にも戻さない**（片道を完結させる = 自動リトライではない）。だから `attempts: 3` を許せる。
  //    冪等性は `WHERE state = 'SUBMITTING'` / `status = 'RESERVED'` の CAS が担う（2 度目は 0 件）。
  'send.settle-unknown',
  // 🔴 T-04-03（docs/05 §9.4）。**`email.dispatch` だけが `attempts: 3` を許される送信**である。
  //    根拠は「宛先が**業務上の外部送信（分類 3 / 4）ではない**」ことであり、その限定は
  //    payload の型（`OperationalMailDispatch`）が担保する（T-05-08 で分類 2 を追加した。
  //    理由は `packages/domain/src/recipient/scope.ts` の `OPERATIONAL_MAIL_RECIPIENT_CLASSES`）。
  //    二重送信そのものは `EmailDispatch.dedupeKey` の `UNIQUE` が止める（再試行しても 1 通）。
  'email.dispatch',
  // 🔴 招待・パスワード再設定。宛先は「招待中の本人 / 本人」に限られる（分類 1 / 2）。
  //    業務上の外部送信を載せる型を持たない（`AccountMailJob.recipientClass`）。
  'account.mail',
  // Webhook 受信後の処理。外部 API を呼ばない（`WebhookDelivery.dedupeKey` + `processedAt` の CAS で冪等）。
  'webhook.process',
  // 🔴 T-04-04（docs/05 §8.3 / §9.9）。**メールを 1 通も送らない**（SES の identity を
  //    作る / 状態を読むだけ）。だから `attempts: 3` を許せる（§9.10「読み取り・作成系。送信ではない」）。
  //    型でも担保されている —— ハンドラの deps は `SesIdentityApi` であり `sendEmail` を持たない。
  'domain.provision',
  'domain.verify',
  'domain.recheck',
  // 🔴 T-05-05（docs/05 §9.6）。**外部への書き込みを 1 つも行わない**（GuardDuty の結果を
  //    受け取って DB を更新するだけ / タグを読むだけ）ので `attempts: 3` を許せる。
  //    冪等性は `FileScanResult` の `UNIQUE(object_key, version_id)` と
  //    `WebhookDelivery.processedAt` の CAS、そして状態遷移の単調性（domain）が担う。
  'scan.apply-result',
  'scan.poll',
  // 🔴 T-07-11（docs/05 §9.8）。席数の日次スナップショット。**外部 API を 1 つも呼ばない**
  //    （`Membership` を数えて `UsageCounter(DAY,'SEAT_COUNT')` に書くだけ）ので `attempts: 3`。
  //    冪等性は `UsageCounter` の `UNIQUE` + `ON CONFLICT`（確定値の上書き）が担う。
  //    ⚠️ T-03-10 の時点でジョブ宣言（`SCHEDULED_JOBS`）とハンドラだけが存在し、
  //    **キュー定義がこの表に無かった**（配線が SP-07 だったため）。T-07-11 で足す。
  'usage.seat-snapshot',
  // 🔴 T-07-06（docs/05 §9.3）。品質ゲートの実行。**外部への送信ではない**が
  //    `attempts: 1` である —— 理由は送信系とは別で、**LLM の再試行は `runRole` の内部で
  //    最大 2 回まで行うため**（docs/05 §7.4）。ジョブ単位で再試行すると、マスキングと
  //    プロンプト構築からやり直しになり `AiUsage` が二重に積まれる（原価が実態と合わなくなる）。
  'gate.run',
  // 🔴 T-07-10（docs/05 §9.3 / `F-027 AC-5`）。AI の日次コスト上限で保留したゲートの自動復帰。
  //    **自分では LLM も外部 API も呼ばない**（保留行を読んで `gate.run` を再 enqueue するだけ）ので
  //    `attempts: 3` を許せる。🔴 **`gate.run` の `attempts: 1` を迂回する経路ではない** ——
  //    再 enqueue された `gate.run` は上限判定を最初から通り、余地が無ければまた保留になる
  //    （`send.hold-release` が §10.2 の事前判定を最初から通らせるのと同じ規律）。
  'gate.hold-release',
  // 🔴 T-08-07（docs/05 §9.5）。提案依頼の期限切れ（`REQUESTED` → `EXPIRED`。毎日 03:20 JST）。
  //    **外部 API を呼ばない**（DB の CAS と監査だけ）ので `attempts: 3` を許せる。冪等性は
  //    母集団の未処理条件（`state='REQUESTED' AND expires_at <= now`）と CAS が担う。
  'proposal-request.expire',
  // 🔴 T-10-02（docs/05 §9.8）。計測の突き合わせ・連続性の検査・検算・月次集計。**外部への書き込みを
  //    1 つも行わない**（`usage.storage-reconcile` はオブジェクトストアを**読む**だけ）。
  //    冪等性: `usage.daily-rollup` は確定値の上書き（SET）、`usage.gap-check` / `usage.storage-reconcile` は
  //    検知結果の UNIQUE + upsert、`cost.monthly-rollup` は `(tenant_id, period_month)` の upsert
  //    （確定行は `WHERE finalized_at IS NULL` で 0 件更新）。
  'usage.daily-rollup',
  'usage.gap-check',
  'usage.storage-reconcile',
  'cost.monthly-rollup',
  // 🔴 T-10-03（docs/02 F-027 / docs/05 §5.8）。上限に対する水準の評価・記録・通知（毎 10 分）。
  //    **LLM も外部 API も呼ばない**（カウンタを読んで `usage_limit_states` と `AuditLog` を書き、
  //    運用メールを `email.dispatch` に積むだけ）ので `attempts: 3` を許せる。冪等性は
  //    `(tenant_id, metric)` の upsert と、`EmailDispatch.dedupeKey`（暦日を含む）の `UNIQUE` が担う。
  'usage.limit-check',
  // 🔴 T-10-12（docs/05 §9.7 / docs/02 F-064 AC-10）。削除予告（`CLOSING → PURGED` の 2 段。毎日 02:08 JST）。
  //    **メールを 1 通も送らない**（`EmailDispatch` を予約して `email.dispatch` を積むだけ）ので `attempts: 3` を許せる。
  //    冪等性は「期限を過ぎ、かつ未処理」の起票条件と `EmailDispatch.dedupeKey`（段 + 暦日を含む）の `UNIQUE` が担う。
  //    🔴 母集団は `CLOSING` のテナント（`ScheduledJobDeclaration.population = 'CLOSING'`。migration 20260926000000）。
  'tenant.closing-notify',
  // 🔴 T-10-09（docs/05 §9.7 / docs/02 F-064 AC-1 / AC-10）。削除の走査（毎日 02:10 JST）と削除の実行（イベント）。
  //    `tenant.purge-scan` は `tenants` の行と `readClosingNoticeDelivery` を読んで `tenant.purge` を積むだけ。
  //    `tenant.purge` は S3 の `DeleteObject`（冪等）と DB の列の消去（`TenantPurgeRun` の CAS + `purged_at`）であり、
  //    **外部への送信ではない**ので `attempts: 3` を許せる。二重の配送確認（開始時の再評価）で「予告なしの削除」を作らない。
  //    🔴 母集団は `CLOSING`（`ScheduledJobDeclaration.population`）。
  'tenant.purge-scan',
  'tenant.purge',
  // 🔴 T-10-09（docs/05 §9.6 `export.generate`。docs/02 F-064 AC-5 / AC-6）。返却データ（CSV 一式の ZIP）の生成。
  //    S3 への `PutObject` は外部 I/O だが**送信ではない**（宛先が無い）。表の値のとおり `attempts: 2`。
  //    冪等性は `DataExportRequest.status` の CAS（`QUEUED → RUNNING`。2 度目は 0 件）。
  'export.generate',
  // AI の再試行はロール実行内で管理する。
  'match.candidates',
  'intake.parse',
  // ✅ 2026-12-03: 登録前の経歴から経歴サマリを作る（`proposal-drafter`）。結果は本人の一時的な実行記録に書くだけ。
  'intake.career-summary',
  // ✅ 2026-12-02: 人材の経歴サマリの AI 下書き（`proposal-drafter`）。外部への送信ではない（下書きを DB に書くだけ）。
  'engineer.career-summary',
] as const;

export type InternalJobName = (typeof INTERNAL_JOB_NAMES)[number];

// 🔴 送信系と内部ジョブが同じ名前を持てないことを型で固定する（片方の分類だけを見て
//    `attempts` を決める実装が入り込む余地を消す）。交差があるとこの行がコンパイルエラーになる。
type AssertDisjointJobNames = [Extract<ExternalSendJobName, InternalJobName>] extends [never] ? true : never;
const JOB_NAME_SETS_ARE_DISJOINT: AssertDisjointJobNames = true;
void JOB_NAME_SETS_ARE_DISJOINT;

/**
 * キューの定義（名前 + 既定ジョブオプション）。
 * BullMQ の `Queue` そのものではない —— 実体化は起動時に `apps/worker` が行う。
 */
export type QueueDefinition<N extends string, O> = {
  readonly name: N;
  readonly defaultJobOptions: O;
};

/**
 * 🔴 送信系キューの唯一の作り方。**オプションを引数に取らない**ので、
 *    呼び出し側が `attempts` を上書きする余地が無い。
 */
export function externalSendQueue<N extends ExternalSendJobName>(
  name: N,
): QueueDefinition<N, ExternalSendQueueOptions> {
  // 🔴 `removeOnComplete: true` の理由は `ExternalSendQueueOptions` の注記（保留 → 再 enqueue が捨てられない）。
  return { name, defaultJobOptions: { attempts: 1, removeOnComplete: true } satisfies ExternalSendQueueOptions };
}

/** 内部ジョブのキュー。`attempts` は 1〜3 のみ（型で制限）。 */
export function internalQueue<N extends InternalJobName>(
  name: N,
  defaultJobOptions: InternalQueueOptions,
): QueueDefinition<N, InternalQueueOptions> {
  return { name, defaultJobOptions };
}

/**
 * 🔴 `email.dispatch` の再試行間隔（docs/05 §9.4「バックオフ 5s/30s」）。
 *    `account.mail` も同じ表を使う（どちらも同じ性質の運用メールであり、待ち方を変える理由が無い）。
 */
export const EMAIL_DISPATCH_BACKOFF_DELAYS_MS = [5_000, 30_000] as const;

/**
 * 🔴 キュー定義の唯一の表。ここに無いキューは存在しない。
 *
 * T-04-01 で送信系 3 本と `send.hold-release` を、T-04-03 で運用メール 2 本と
 * `webhook.process` を置いた。`gate.*` / `ai.*` / 日次ジョブ等は、それぞれのジョブを実装する
 * タスクが**この表に追記する**（別の場所に作らない）。
 */
export const QUEUE_DEFINITIONS = {
  // 🔴 不可（docs/05 §9.10）: 外部への到達が確定した後の再試行は二重送信そのもの。
  'send.proposal': externalSendQueue('send.proposal'),
  'send.interview-invite': externalSendQueue('send.interview-invite'),
  'send.contract': externalSendQueue('send.contract'),
  // 保留の自動復帰（docs/05 §9.4）。外部 API を呼ばないので再試行してよい。
  'send.hold-release': internalQueue('send.hold-release', { attempts: 3 }),
  // 🔴 T-09-07（docs/05 §10.6）。`SUBMITTING` 滞留の確定（`UNKNOWN` + `SUBMIT_FAILED`）。外部 API を呼ばず
  //    `APPROVED` に戻さない。`jobId` はスケジュールの slot であり冪等キーではないため `removeOnComplete` を付けない。
  'send.settle-unknown': internalQueue('send.settle-unknown', { attempts: 3 }),
  // 🔴 運用メール（docs/05 §9.4 / §9.10「可（限定）」）。`dedupeKey` の `UNIQUE` で冪等。
  'email.dispatch': internalQueue('email.dispatch', {
    attempts: 3,
    backoff: { type: 'stepped', delaysMs: EMAIL_DISPATCH_BACKOFF_DELAYS_MS },
  }),
  'account.mail': internalQueue('account.mail', {
    attempts: 3,
    backoff: { type: 'stepped', delaysMs: EMAIL_DISPATCH_BACKOFF_DELAYS_MS },
  }),
  // Webhook 受信後の処理（docs/05 §9.4）。`WebhookDelivery` の `UNIQUE` + CAS で冪等。
  'webhook.process': internalQueue('webhook.process', {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5_000 },
  }),
  // 🔴 T-04-04（docs/05 §9.9）。送信元ドメインの登録・検証・日次の再確認。
  //    冪等: SES 側は「既にある」を成功として扱い、DB 側は `WHERE state <> 'VERIFIED'` /
  //    `state='VERIFIED'` の条件付き更新である。
  'domain.provision': internalQueue('domain.provision', {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5_000 },
  }),
  'domain.verify': internalQueue('domain.verify', {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5_000 },
  }),
  'domain.recheck': internalQueue('domain.recheck', { attempts: 3 }),
  // 🔴 T-05-05（docs/05 §9.6）。スキャン結果の適用と滞留の保険。
  //    `scan.apply-result` は `webhook.process` と同じ性質（受信済みの行を処理するだけ）なので
  //    同じバックオフにする。`scan.poll` はスケジュール実行（毎 5 分）でありバックオフ不要。
  'scan.apply-result': internalQueue('scan.apply-result', {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5_000 },
  }),
  'scan.poll': internalQueue('scan.poll', { attempts: 3 }),
  'match.candidates': internalQueue('match.candidates', { attempts: 1 }),
  'intake.parse': internalQueue('intake.parse', { attempts: 1 }),
  // ✅ 2026-12-03: LLM の再試行は `runRole` の内部で完結する（`intake.parse` と同じ）。
  'intake.career-summary': internalQueue('intake.career-summary', { attempts: 1 }),
  // ✅ 2026-12-02: 経歴サマリの AI 下書き。
  //    - `attempts: 1` … LLM の再試行は `runRole` の内部で完結する（`gate.run` と同じ）。
  //    - 🔴 `removeOnComplete: true` … `jobId`（人材 × 入力のハッシュ）を重複排除に使うため。完了の記録が残ると
  //      同じ入力の再作成の依頼が静かに捨てられる（`gate.run` と同じ壊れ方）。
  'engineer.career-summary': internalQueue('engineer.career-summary', { attempts: 1, removeOnComplete: true }),
  // 🔴 T-07-11（docs/05 §9.8）。席数の日次スナップショット（毎日 01:00 JST）。
  //    `scan.poll` と同じ性質（読み取り + 冪等な upsert）なのでバックオフを持たない。
  'usage.seat-snapshot': internalQueue('usage.seat-snapshot', { attempts: 3 }),
  // 🔴 T-07-06（docs/05 §9.1 / §9.3）。品質ゲートの実行。
  //    - `attempts: 1` … LLM の再試行は `runRole` の内部で完結する（上記 `INTERNAL_JOB_NAMES` の 🔴）。
  //    - 🔴 `removeOnComplete: true` … **`jobId` を冪等キーに使うキューだから必須**である。
  //      BullMQ は同じ `jobId` が completed / failed セットに残っている間 `add` を無視するため、
  //      HELD（AI 上限で未実行）として**正常終了**した記録が残ると、`gate.hold-release` と
  //      #39 の再 enqueue が**静かに捨てられ**、対象が `GATE_RUNNING` に留まり続ける
  //      （`CLAUDE.md` §11.1 の「成功したように見えて実際には起きていない」と同型の壊れ方）。
  //    - 🔴 `removeOnFail` は付けない。failed の記録は §16.5 の失敗ジョブ数の根拠であり、
  //      失敗した `gate.run` の再実行（§9.10）は「その failed 記録を消す」ことを手順に含む。
  'gate.run': internalQueue('gate.run', { attempts: 1, removeOnComplete: true }),
  // 🔴 T-07-10（docs/05 §9.3 / §9.10「可」）。保留したゲートの自動復帰（毎 10 分）。
  //    - `attempts: 3` … 冪等である（走査は「保留行がある」という未処理条件で決まり、
  //      再 enqueue は `gate.run` の `jobId` 重複排除と完了 CAS が 1 回に収束させる）。
  //    - 🔴 `removeOnComplete` を付けない。このキューの `jobId` は冪等キーではなく
  //      スケジュールの slot（`{jobName}:{slot}`。§9.1）であり、`gate.run` のように
  //      「同じ ID で積み直す」運用をしないため、completed が残っても捨てられる `add` が無い。
  'gate.hold-release': internalQueue('gate.hold-release', { attempts: 3 }),
  // 🔴 T-08-07（docs/05 §9.5「`proposal-request.expire` … `attempts: 3` / 状態 CAS」）。
  //    - `attempts: 3` … 冪等である（未処理条件 + CAS。2 度目は 0 件）。外部 API を呼ばない。
  //    - `removeOnComplete` を付けない。`jobId` はスケジュールの slot（`{jobName}:{slot}`。§9.1）であり
  //      冪等キーではない（`gate.hold-release` と同じ理由）。
  'proposal-request.expire': internalQueue('proposal-request.expire', { attempts: 3 }),
  // 🔴 T-10-02（docs/05 §9.8 の表のとおり）。`usage.storage-reconcile` だけ `attempts: 2`
  //    （オブジェクトストアの走査は読み取りだが外部 I/O であり、表の値に従う）。
  //    いずれも `jobId` はスケジュールの slot であり冪等キーではないため `removeOnComplete` を付けない。
  'usage.daily-rollup': internalQueue('usage.daily-rollup', { attempts: 3 }),
  'usage.gap-check': internalQueue('usage.gap-check', { attempts: 3 }),
  'usage.storage-reconcile': internalQueue('usage.storage-reconcile', { attempts: 2 }),
  'cost.monthly-rollup': internalQueue('cost.monthly-rollup', { attempts: 3 }),
  // 🔴 T-10-03（docs/02 F-027）。水準の評価・記録・通知（毎 10 分）。読み取り + 冪等な upsert + `dedupeKey`。
  'usage.limit-check': internalQueue('usage.limit-check', { attempts: 3 }),
  // 🔴 T-10-12（docs/05 §9.7 の表のとおり `attempts: 3`）。削除予告の起票（毎日 02:08 JST）。読み取り + `dedupeKey` の
  //    `UNIQUE`。`jobId` はスケジュールの slot であり冪等キーではないため `removeOnComplete` を付けない。
  'tenant.closing-notify': internalQueue('tenant.closing-notify', { attempts: 3 }),
  // 🔴 T-10-09（docs/05 §9.7 の表のとおり `attempts: 3`）。削除の走査（毎日 02:10 JST）。`jobId` はスケジュールの slot であり
  //    冪等キーではないため `removeOnComplete` を付けない。
  'tenant.purge-scan': internalQueue('tenant.purge-scan', { attempts: 3 }),
  // 🔴 T-10-09（docs/05 §9.7 の表のとおり `attempts: 3`）。削除の実行（イベント）。
  //    - 🔴 `removeOnComplete: true` … **`jobId`（`tenant.purge.{tenantId}`）を重複排除に使うキューだから必須**。
  //      配送未確認で no-op として**正常終了**した記録が残ると、翌日の `tenant.purge-scan` の再 enqueue が静かに捨てられ、
  //      予告が配送されても削除が永久に進まない（`gate.run` と同じ壊れ方。§9.1）。
  //    - `removeOnFail` は付けない（failed の記録は `A-005` の失敗ジョブ数の根拠。`TenantPurgeRun.status='FAILED'` とは別の観測）。
  'tenant.purge': internalQueue('tenant.purge', { attempts: 3, removeOnComplete: true }),
  // 🔴 T-10-09（docs/05 §9.6 の表のとおり `attempts: 2`）。返却データの生成（イベント）。`jobId` は `export.generate.{exportRequestId}`
  //    であり、`removeOnComplete: true` は `tenant.purge` と同じ理由（再依頼は別の `DataExportRequest` = 別の `jobId` だが、規律を揃える）。
  'export.generate': internalQueue('export.generate', { attempts: 2, removeOnComplete: true }),
} as const;

// ---------------------------------------------------------------------------
// gate.run の冪等キー（docs/05 §9.3 / §9.10。T-07-06）
// ---------------------------------------------------------------------------

/**
 * `gate.run` の payload（docs/05 §9.3）。
 *
 * 🔴 **enqueue 側（`apps/web` の #39 / `gate.hold-release`）と実行側（`apps/worker`）の契約**を
 *    1 箇所に置く（`AccountMailJob` / `DomainJob` と同じ整理）。両側が別々に型を持つと、
 *    片方だけが項目を増やしたときに `jobId` の材料がずれ、**重複排除が静かに効かなくなる**。
 * 🔴 `contentHash` を payload に含めるのは、**その内容を検査したという事実**を
 *    `ReviewGate.contentHash` に残すためである（§11.5。承認 CAS がこの値で一致を見る）。
 */
export type GateRunJob = {
  readonly tenantId: string;
  /** `ReviewGate.targetType`（値集合の出所は `@ses/domain` の `GATE_TARGET_TYPES`）。 */
  readonly targetType: string;
  readonly targetId: string;
  readonly contentHash: string;
};

/** `gate.run` のキュー名（`QUEUE_DEFINITIONS` のキーと同じ。文字列を書き写さない）。 */
export const GATE_RUN_JOB = 'gate.run' satisfies InternalJobName;

/** AI 候補選出のキューには、本文や候補者情報を載せない。 */
export const MATCH_CANDIDATES_JOB = 'match.candidates' satisfies InternalJobName;
export type MatchCandidatesJob = { readonly tenantId: string; readonly runId: string };
export type MatchCandidatesJobQueue = { enqueue(job: MatchCandidatesJob): Promise<void> };

export const INTAKE_PARSE_JOB = 'intake.parse' satisfies InternalJobName;
/**
 * ✅ 2026-12-03: 登録前の経歴から経歴サマリを作る。🔴 キューには本文を載せない（テナントと実行記録の ID だけ。
 *    入力は伏せた後の事実だけが `intake_ai_runs` にあり、ジョブが読み直す）。
 */
export const INTAKE_CAREER_SUMMARY_JOB = 'intake.career-summary' satisfies InternalJobName;

/**
 * ✅ 2026-12-02: 経歴サマリの AI 下書き（`engineer.career-summary`）。🔴 キューには本文・経歴を載せない
 *    （テナント・人材・入力のハッシュ・契機だけ）。入力はジョブが DB から読み直す。
 */
export const ENGINEER_CAREER_SUMMARY_JOB = 'engineer.career-summary' satisfies InternalJobName;
export type EngineerCareerSummaryJob = {
  readonly tenantId: string;
  readonly engineerId: string;
  /** enqueue 時点の入力（経歴の行 + スキル名・年数）の sha256。 */
  readonly inputHash: string;
  /** `SAVE` = 人材の保存 / `REQUEST` = 利用者の明示的な再作成の依頼。 */
  readonly trigger: 'SAVE' | 'REQUEST';
};

/**
 * 🔴 `jobId` = 人材 × 入力のハッシュ（**契機を含めない**）。同じ入力の保存と依頼が重なっても 1 本に収束する。
 *    区切りは `.`（BullMQ の `jobId` に `:` を使えない。`gateRunJobId` の 🔴）。
 */
export function engineerCareerSummaryJobId(job: Pick<EngineerCareerSummaryJob, 'engineerId' | 'inputHash'>): string {
  return [ENGINEER_CAREER_SUMMARY_JOB, job.engineerId, job.inputHash].join('.');
}

export type EngineerCareerSummaryEnqueueOutcome = 'ENQUEUED' | 'BLOCKED_BY_FAILED_JOB';

export type EngineerCareerSummaryJobQueue = {
  enqueue(job: EngineerCareerSummaryJob): Promise<EngineerCareerSummaryEnqueueOutcome>;
  /** 🔴 `failed` のときだけ消す（利用者の明示的な依頼の経路だけが呼ぶ。`shouldRemoveGateRunJob` と同じ規則）。 */
  removeFailedJob(job: Pick<EngineerCareerSummaryJob, 'engineerId' | 'inputHash'>): Promise<GateRunFailedJobRemoval>;
};
export type IntakeParseJob = { readonly tenantId: string; readonly runId: string };
export type IntakeParseJobQueue = { enqueue(job: IntakeParseJob): Promise<void> };

/**
 * 🔴 区切り文字（docs/05 §9.3 のスケッチは `:` だったが **`.` に変えた**。T-07-08 / §11.10）。
 *
 * 🔴 **理由は BullMQ の実装制約である**（実測。`bullmq@6` の `Job.validateOptions`）:
 *    カスタム `jobId` に `:` を含められない（Redis のキー名前空間が `bull:{queue}:{id}` の形で
 *    `:` を使うため）。`:` を使うと `add` が例外になり、**レビュー依頼が丸ごと失敗する**。
 * 🔴 意味は 1 ビットも変わらない —— この ID に求められるのは
 *    「(対象種別 × 対象 × 内容) が同じなら同じ文字列」だけであり、区切りの見た目ではない。
 *    **この ID をパースする実装を書かないこと**（`jobId` は不透明な鍵である）。
 */
const GATE_RUN_JOB_ID_SEPARATOR = '.';

/**
 * 🔴 `gate.run` の `jobId`（docs/05 §9.3 / §11.10）。**同一対象・同一内容のゲートを多重化させない。**
 *
 * BullMQ は同じ `jobId` の待機中・実行中ジョブを重複排除する。#39 の手動再実行と
 * `gate.hold-release` の自動再実行が同時に走っても、**キューに乗るのは 1 本**である
 * （確定後の抑止は DB 側 —— 開始時の `execution='DONE'` 行チェックと HELD 完了 CAS。§9.3）。
 *
 * 🔴 **組み立てを 2 箇所に書かない。** 材料の順序が 1 つでも違えば別の `jobId` になり、
 *    重複排除は「書いてあるだけ」になる。
 */
export function gateRunJobId(job: GateRunJobKey): string {
  return [GATE_RUN_JOB, job.targetType, job.targetId, job.contentHash].join(
    GATE_RUN_JOB_ID_SEPARATOR,
  );
}

/** `jobId` を決める材料（対象 1 件 × 内容 1 版）。 */
export type GateRunJobKey = Pick<GateRunJob, 'targetType' | 'targetId' | 'contentHash'>;

/**
 * 🔴 失敗した `gate.run` を消したかどうか（docs/05 §9.10 ②）。T-07-08。
 *
 * - `REMOVED` … `failed` だったので消した（同 `jobId` の再 enqueue が通るようになる）
 * - 🔴 `NOT_FAILED` … `waiting` / `active` だった。**消さない**（走っているものを止めない。
 *   この場合の再 enqueue は BullMQ の重複排除で no-op になる）
 * - `NOT_FOUND` … その `jobId` のジョブが無い（`removeOnComplete: true` で消えている等）
 */
export type GateRunFailedJobRemoval = 'REMOVED' | 'NOT_FAILED' | 'NOT_FOUND';

/**
 * 🔴 enqueue の帰結（T-07-10）。**「積んだつもりで積まれていない」を呼び出し側に返すためにある。**
 *
 * - `ENQUEUED` … 待機中・実行中のジョブがある（新しく積んだか、同 `jobId` が既に走っている）
 * - 🔴 `BLOCKED_BY_FAILED_JOB` … **同じ `jobId` の `failed` 記録が残っており、`add` が
 *   静かに無視された**（BullMQ の仕様。`removeOnFail` を付けていないため起こりうる。§9.1）
 *
 * 🔴 **`void` にしてはならない。** `add` は例外を投げないので、戻り値が無いと呼び出し側は
 *    「積めなかった」ことを知る手段が 1 つも無くなる —— `gate.hold-release` が
 *    「復帰させた」と報告しながら実際には何も起きない（`CLAUDE.md` §11.1）状態が
 *    10 分ごとに繰り返される。
 * 🔴 復帰の手順は `removeFailedJob`（§9.10 ②）であり、**それを呼ぶのは #39 / #28 の
 *    利用者操作だけ**である（失敗記録を自動で消すと §16.5 の失敗ジョブ数から消え、
 *    壊れていることに誰も気づけなくなる。§9.10 ①）。
 */
export type GateRunEnqueueOutcome = 'ENQUEUED' | 'BLOCKED_BY_FAILED_JOB';

/**
 * 🔴 `gate.run` の enqueue 側の契約（`apps/web` の #39 と `apps/worker` の
 *    `gate.hold-release` が使う。docs/05 §9.3 / §9.10）。
 *
 * 🔴 **`jobId` を引数に取らない。** 実装が `gateRunJobId(job)` で組み立てるため、
 *    呼び出し側が別の文字列を渡す余地が無い（組み立てが 2 箇所に散ると重複排除が
 *    「書いてあるだけ」になる。`gateRunJobId` の 🔴）。
 * 🔴 **`attempts` / `backoff` を引数に取らない**（既定ジョブオプションは `QUEUE_DEFINITIONS`
 *    だけが決める。§9.1 / §17.2 #6）。
 */
export type GateRunJobQueue = {
  /** 🔴 積めたかどうかを返す（`BLOCKED_BY_FAILED_JOB` の 🔴 を参照）。 */
  enqueue(job: GateRunJob): Promise<GateRunEnqueueOutcome>;
  /**
   * 🔴 §9.10 ②「**状態が `failed` のときだけ** `Job.remove()`」。
   *    `removeOnFail` を付けていない（§9.1）ため、失敗の記録が残ったままだと
   *    **同じ `jobId` の `add` が静かに捨てられる**（対象が `GATE_RUNNING` に留まり続ける）。
   */
  removeFailedJob(key: GateRunJobKey): Promise<GateRunFailedJobRemoval>;
};

/**
 * 🔴 「消してよいのは `failed` だけ」という規則（docs/05 §9.10 ②）。**判定はここ 1 箇所**である。
 *
 * 実装（BullMQ）はこの関数を通してから `Job.remove()` を呼ぶ。規則を実装の中に
 * インラインで書くと、Redis を立てないと検証できない判断になってしまう。
 *
 * @param state `Job.getState()` の値（未存在は `null`）。BullMQ の `JobState` は
 *        `completed` / `failed` / `active` / `delayed` / `prioritized` / `waiting` /
 *        `waiting-children` と `unknown` を取りうる。
 */
export function shouldRemoveGateRunJob(state: string | null): boolean {
  return state === 'failed';
}

// ---------------------------------------------------------------------------
// send.proposal の契約（docs/05 §9.4 / §10.2 / §10.4。T-09-06）
// ---------------------------------------------------------------------------

/** `send.proposal` のキュー名（`QUEUE_DEFINITIONS` のキーと同じ。文字列を書き写さない）。 */
export const SEND_PROPOSAL_JOB = 'send.proposal' satisfies ExternalSendJobName;

/**
 * `send.proposal` の payload（docs/05 §9.4。T-09-05 の申し送りで `requestedBy` を、T-09-06 で `enqueuedAt` を足した）。
 *
 * 🔴 **enqueue 側（`apps/web` の #43 / #44 と `apps/worker` の `send.hold-release`）と実行側の契約**を 1 箇所に置く
 *    （`GateRunJob` と同じ整理）。
 * 🔴 `attemptSeq` は**人間の操作の時点で採番済み**の値である（`nextSendAttemptSeq`。docs/05 §10.1 / §10.6）。
 *    ジョブはこの値を `SendAttempt` に**書く**だけで、自分で数えない。
 * 🔴 `requestedBy` は `attemptSeq >= 2`（人間の再送 = `RESEND`）で必須。`1`（`INITIAL`）では無視される。
 *    整合はジョブの入口（payload の検証）で落とす（`SendAttemptOriginError` を ③ の後に出さない。T-09-05 申し送り 9）。
 * 🔴 `enqueuedAt` は ②-a の遅延判定（`SEND_STALE_THRESHOLD_MINUTES`）の起点。ISO 8601（UTC）。
 */
export type SendProposalJob = {
  readonly tenantId: string;
  readonly proposalId: string;
  readonly attemptSeq: number;
  readonly requestedBy: string | null;
  readonly enqueuedAt: string;
};

/** `jobId` を決める材料（提案 1 件 × 試行 1 回）。 */
export type SendProposalJobKey = Pick<SendProposalJob, 'proposalId' | 'attemptSeq'>;

/**
 * 🔴 区切り文字は `.`（`gateRunJobId` と同じ理由 —— BullMQ はカスタム `jobId` に `:` を含められない）。
 *    `idempotency_key`（`proposal:{id}:{seq}`。`packages/domain`）とは**別の文字列**である。あちらは DB の
 *    `UNIQUE`、こちらは BullMQ の重複排除であり、役割が違う（この ID をパースする実装を書かない）。
 */
const SEND_PROPOSAL_JOB_ID_SEPARATOR = '.';

/**
 * 🔴 `send.proposal` の `jobId`（docs/05 §9.4 / §10.4 の決着）。**同じ提案・同じ試行のジョブを多重化させない。**
 *
 * BullMQ は同じ `jobId` の待機中・実行中（delayed を含む）ジョブを重複排除する。#43 の二重押下と
 * `send.hold-release` の再 enqueue が重なっても**キューに乗るのは 1 本**である。🔴 **これは補助であり、
 * 二重送信を止める防御線は DB 側**（§10.2 ②-d の `readSendAttempt` / ③ の CAS / ④ の `UNIQUE`）にある。
 * completed は `removeOnComplete: true`（`externalSendQueue`）で即座に消え、保留後の再 enqueue を阻まない。
 */
export function sendProposalJobId(key: SendProposalJobKey): string {
  return [SEND_PROPOSAL_JOB, key.proposalId, String(key.attemptSeq)].join(SEND_PROPOSAL_JOB_ID_SEPARATOR);
}

/**
 * 🔴 enqueue の帰結（`GateRunEnqueueOutcome` と同じ理由で `void` にしない）。
 *
 * - `ENQUEUED` … 待機中・遅延中・実行中のジョブがある（新しく積んだか、同 `jobId` が既に居る）
 * - 🔴 `BLOCKED_BY_FAILED_JOB` … 同じ `jobId` の `failed` 記録が残っており `add` が静かに無視された
 *   （`removeOnFail` を付けていないため起こりうる）。#43 は 500 相当で利用者に見せ、`send.hold-release` は
 *   「復帰させた」と数えない。**失敗記録を自動で消さない**（§16.5 の失敗ジョブ数から消えると、壊れていることに
 *   誰も気づけなくなる）
 */
export type SendJobEnqueueOutcome = 'ENQUEUED' | 'BLOCKED_BY_FAILED_JOB';

/**
 * 🔴 `send.proposal` の enqueue 側の契約（`apps/web` の #43 / #44 と `apps/worker` の `send.hold-release` が使う）。
 *
 * 🔴 **`jobId` を引数に取らない**（実装が `sendProposalJobId(job)` で組み立てる）。
 * 🔴 **`attempts` / `backoff` / `delay` を引数に取らない**（既定ジョブオプションは `QUEUE_DEFINITIONS` だけが決める。
 *    §9.1 / §17.2 #6。分次レートの待機〔`DEFER`〕は enqueue 側ではなく実行側が `deferJob` で行う）。
 */
export type SendProposalJobQueue = {
  enqueue(job: SendProposalJob): Promise<SendJobEnqueueOutcome>;
};

/**
 * 🔴 ジョブの**待機**（docs/05 §10.5「分次レート（`DEFER`）は遅延ではなく待機であり、`sendHoldReasonKey` を
 *    立てずに同じ `attemptSeq` のまま `retryAfterSec` 後に再スケジュールする」）を実行側が表す印。
 *
 * ハンドラがこの値を**返す**と、BullMQ の配線（`bullmq.ts`）が**同じジョブ**を `retryAfterMs` 後の delayed に移す
 * （`Job.moveToDelayed`）。新しいジョブを `add` しない —— 同じ `jobId` が `active` の間は `add` が無視されるため、
 * 「再スケジュールしたつもりで捨てられた」を作らない。**`attempts` を消費しない**（再試行ではない）。
 * 🔴 `bullmq` に依存しないこの定義から `instanceof` ではなく形で判定する（`isJobDeferral`）。
 */
export type JobDeferral = {
  readonly kind: 'DEFER_JOB';
  readonly retryAfterMs: number;
};

export function deferJob(retryAfterMs: number): JobDeferral {
  if (!Number.isInteger(retryAfterMs) || retryAfterMs <= 0) {
    // 🔴 0 / 負数は「即時に同じ判定へ戻る」busy loop になる。黙って通さない。
    throw new RangeError(`retryAfterMs は 1 以上の整数である必要があります（${String(retryAfterMs)}）。`);
  }
  return { kind: 'DEFER_JOB', retryAfterMs };
}

export function isJobDeferral(value: unknown): value is JobDeferral {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { kind?: unknown }).kind === 'DEFER_JOB' &&
    typeof (value as { retryAfterMs?: unknown }).retryAfterMs === 'number'
  );
}

// ---------------------------------------------------------------------------
// tenant.purge / export.generate の契約（docs/05 §9.7 / §9.6。T-10-09）
// ---------------------------------------------------------------------------

/** `tenant.purge` のキュー名（`QUEUE_DEFINITIONS` のキーと同じ。文字列を書き写さない）。 */
export const TENANT_PURGE_JOB = 'tenant.purge' satisfies InternalJobName;

/**
 * `tenant.purge` の payload（docs/05 §9.7）。
 * 🔴 **enqueue 側（`tenant.purge-scan`）と実行側（`tenant.purge`）の契約**を 1 箇所に置く（`GateRunJob` と同じ整理）。
 *    `tenantId` はファンアウトが確定させた値であり、リクエスト入力から来ない（`CLAUDE.md` §3.1）。
 * 🔴 「配送確認済み」の事実を payload に載せない —— 実行側は**開始時にもう一度** `readClosingNoticeDelivery` を呼ぶ
 *    （payload の真偽値を信じると、直接 enqueue した 1 件で予告なしの削除が成立する）。
 */
export type TenantPurgeJob = {
  readonly tenantId: string;
};

/**
 * 🔴 `tenant.purge` の `jobId`。**同じテナントの削除を多重化させない**（1 テナントに 1 本）。
 *    区切りは `.`（`gateRunJobId` と同じ理由 —— BullMQ はカスタム `jobId` に `:` を含められない）。
 *    確定後の抑止は DB 側（`TenantPurgeRun` の `RUNNING` / `COMPLETED` と `tenants.lifecycle_state` の CAS）にある。
 */
export function tenantPurgeJobId(job: TenantPurgeJob): string {
  return [TENANT_PURGE_JOB, job.tenantId].join('.');
}

/** enqueue の帰結（`GateRunEnqueueOutcome` と同じ理由で `void` にしない）。 */
export type TenantPurgeEnqueueOutcome = 'ENQUEUED' | 'BLOCKED_BY_FAILED_JOB';

/** `tenant.purge` の enqueue 側の契約（`tenant.purge-scan` が使う）。`jobId` / `attempts` を引数に取らない。 */
export type TenantPurgeJobQueue = {
  enqueue(job: TenantPurgeJob): Promise<TenantPurgeEnqueueOutcome>;
};

/** `export.generate` のキュー名。 */
export const EXPORT_GENERATE_JOB = 'export.generate' satisfies InternalJobName;

/**
 * `export.generate` の payload（docs/05 §9.6）。enqueue 側は `apps/web` の #77、実行側は `apps/worker`。
 * 🔴 `tenantId` は認証コンテキスト（#77 の `ctx.tenantId`）から来る。`exportRequestId` は #77 が作った `DataExportRequest.id`。
 */
export type ExportGenerateJob = {
  readonly tenantId: string;
  readonly exportRequestId: string;
};

/** `export.generate` の `jobId`（依頼 1 件に 1 本）。 */
export function exportGenerateJobId(job: ExportGenerateJob): string {
  return [EXPORT_GENERATE_JOB, job.exportRequestId].join('.');
}

export type ExportGenerateEnqueueOutcome = 'ENQUEUED' | 'BLOCKED_BY_FAILED_JOB';

/** `export.generate` の enqueue 側の契約（#77 が使う）。 */
export type ExportGenerateJobQueue = {
  enqueue(job: ExportGenerateJob): Promise<ExportGenerateEnqueueOutcome>;
};

export type QueueName = keyof typeof QUEUE_DEFINITIONS;

/** 定義済みのキューを名前で引く（未定義の名前は型で弾かれる）。 */
export function queueDefinition<N extends QueueName>(name: N): (typeof QUEUE_DEFINITIONS)[N] {
  return QUEUE_DEFINITIONS[name];
}

/**
 * 🔴 実行時の名前がキュー定義に存在するか（T-07-11）。
 *
 * 🔴 **なぜ要るか**: ジョブの**宣言**（`apps/worker` の `SCHEDULED_JOBS`）は文字列の `name` を持ち、
 *    この表とは別に管理されている。実際に `usage.seat-snapshot` は **T-03-10 で宣言だけが置かれ、
 *    キュー定義がこの表に無いまま SP-07 まで残った**（配線が無かったので誰も気づかなかった）。
 *    起動配線はこの述語を通し、**定義の無い名前で `Queue` を作ろうとしたら起動時に落とす**
 *    （`undefined` のまま BullMQ に渡すと、意味の分からない TypeError になる）。
 */
export function isQueueName(value: string): value is QueueName {
  return Object.hasOwn(QUEUE_DEFINITIONS, value);
}
