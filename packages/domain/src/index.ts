// packages/domain/src/index.ts
// 主平面 / ワーカーから使ってよいものだけを export する（docs/05 §2.1）。
export * from './state/index.js';
// 🔴 利用量の集計キー（docs/05 §3.8 / §9.8）。packages/db と packages/ai の**両方**が
//    同じ規則で `UsageCounter.periodKey` を作る必要があるため domain に置く（T-03-10）。
export {
  previousMonthPeriodKey,
  USAGE_PERIOD_TIME_ZONE,
  usagePeriodKey,
  type UsagePeriodKind,
} from './usage/period-key.js';
// 🔴 T-07-04: 金額（USD）の十進文字列 ↔ micro-USD の変換。単価計算（`ai/pricing.ts`）・
//    上限判定（`quota/ai-cost.ts`）・予約と補正（`packages/db`）が同じ 1 実装を使う。
export { USD_MICRO_SCALE, formatUsdMicros, parseUsdMicros } from './usage/usd.js';
// 🔴 T-10-02: 計測の連続性・検算・月次集計（docs/05 §9.8 / §5.9 / `F-026 AC-3`〜`AC-5`）。
//    判定と算出は純粋関数としてここに置き、材料を揃えるのは `packages/db`、起動は `apps/worker`。
export {
  compareDayKeys,
  dayRangeOfMonth,
  daysInMonth,
  enumerateDayKeys,
  monthKeyOfDay,
  parseDayKey,
  parseMonthKey,
  shiftDayKey,
  shiftMonthKey,
} from './usage/day-keys.js';
export {
  detectUsageGaps,
  usageGapWindow,
  type UsageGapFinding,
  type UsageGapInput,
  type UsageGapMetric,
  type UsageGapWindowInput,
} from './usage/gap-check.js';
export {
  reconcileStorageUsage,
  type StorageReconcileDecision,
  type StorageReconcileInput,
} from './usage/storage-reconcile.js';
export {
  PRICING_RULESET_V1,
  PRICING_RULESET_VERSION,
  type PricingRuleset,
} from './usage/pricing-ruleset.js';
export {
  computeTenantMonthlyCost,
  estimateEmailCostMicros,
  estimateStorageCostMicros,
  type BillingTerms,
  type EmailTenantsBilling,
  type MonthlyCostBreakdown,
  type MonthlyCostInput,
} from './usage/monthly-cost.js';
// 🔴 T-11-02: 「件数 × 1 件あたり標準原価」に対する実原価の倍率（docs/02 `F-063 AC-5` / docs/03 §7.6.1）。
//    運営者向け（API-A6）だけが読む。件数と金額を別々に計測した結果を突き合わせるだけで、どちらの値も変えない。
export {
  AI_UNIT_STANDARD_COST_USD_V1,
  computeUnitCostRatio,
  type UnitCostRatio,
  type UnitCostRatioInput,
} from './usage/unit-cost-ratio.js';
// 🔴 宛先分類（docs/05 §8.2 / docs/02 章 7.6 NFR-ENV-1）。`packages/db`（分類する側）と
//    `packages/connectors`（`EmailSender.send` の必須引数として受け取る側）の**両方**が
//    同じ union を知る必要があり、両者の共有点は domain しか無い（T-04-02）。
export * from './recipient/index.js';
// 🔴 T-04-03: テナント単位のメール送信上限（docs/05 §8.7 / `F-027 AC-2`）。
//    日次超過 = 停止 / 分次超過 = 待機 の区別を、判定する側（ジョブ）と表示する側（SP-10）が
//    同じ 1 つの関数から得る。
export * from './quota/index.js';
// 🔴 T-05-01: ① 集める の値集合（都道府県コード）。台帳の入力（`S-007`）・検索（`F-009`）・
//    案件（`F-013`）・匿名候補（`F-017`）が同じ表を指す必要があるため domain に置く。
export * from './ledger/index.js';
// 🔴 T-05-04: オブジェクトキーの規約（docs/05 §14.1）。キーを組み立てる側（`apps/web`）と
//    署名する側（`packages/connectors`）が**同じ 1 つの規約**を見る必要があるため domain に置く。
export * from './storage/index.js';
// 🔴 T-07-01: AI ロールの値集合（docs/05 §7.1 / §3.8 / CLAUDE.md §12.2）。
//    実行する側（`packages/ai`）と CHECK を持つ側（`packages/db`）は相互に依存できないため、
//    値集合の単一出所を domain に置く（`RecipientClass` / `ScanStatus` と同じ整理）。
export * from './ai/index.js';
// 🔴 T-07-05: 品質ゲートの値集合と指摘の構造（docs/05 §3.6 / §11）。出力スキーマを組み立てる側
//    （`packages/ai`）・整合層の照合（T-07-07）・保存と整形（`packages/db` / `apps/web`）が
//    同じ 1 つの構造を見るため domain に置く。
export * from './gate/index.js';
// 🔴 T-08-01: 匿名共有（CLAUDE.md §3.1 経路 4）の丸め（docs/05 §4.6 / docs/03 §4.13）。
//    Phase 1 の検索（`F-009`）と Phase 2 のスコア表示（`F-029`）が同じ 1 実装を使う必要があり、
//    「同じ入力に同じ出力」を証明できる場所は domain しか無い。
export * from './anonymize/index.js';
// 🔴 T-05-05: スキャン状態の値集合と遷移規則（docs/05 §3.4 / §8.5 / §9.6）。
//    正規化する側（`packages/connectors`）と CHECK を持つ側（`packages/db`）は相互に
//    依存できない（`CLAUDE.md` §2.1）ため、値集合の単一出所を domain に置く。
export * from './scan/index.js';
// 🔴 T-09-05: 外部送信の冪等性キー（決定的）と予約トークン 3 種（docs/05 §10.1 / §10.2）。
//    発行する側（`packages/db`）と必須引数に取る側（`packages/connectors`）の共有点は domain しか無い。
//    `SendAttemptToken` のブランドは export しない（生成は `packages/db/src/send.ts` の 1 箇所）。
export {
  idempotencyKey,
  InvalidIdempotencyKeyInputError,
  isSendEntityType,
  isValidAttemptSeq,
  SEND_ENTITY_TYPES,
  type DispatchToken,
  type MeterSubmissionToken,
  type SendAttemptToken,
  type SendEntityType,
} from './idempotency.js';
// 🔴 T-09-06: 外部送信の保留（docs/05 §10.4 / §10.5）。値集合（7 値）は CHECK を持つ側（`packages/db`）と
//    判定する側（`apps/worker` / `apps/web`）が同じ 1 つを見る。`GATE_STALE` だけが自動復帰の対象外。
export {
  AUTO_RELEASABLE_SEND_HOLD_REASON_KEYS,
  isAutoReleasableSendHoldReason,
  isSendHoldReasonKey,
  isSendStale,
  isTenantResolvableSendHoldReason,
  SEND_HOLD_REASON_KEYS,
  type SendHoldReasonKey,
  type SendStalenessInput,
} from './send/hold.js';
// 🔴 T-11-03: 監査ログ `summary` の運営者向けマスキング（docs/05 §5.5 第 2 層 / `F-058 AC-1` / `AC-3`）。
//    `packages/ai` の `mask()` は LLM 入力専用（単一経路。`tests/static/ai-single-path.test.ts`）であり
//    管理平面の表示に流用しない。決定的で I/O を持たないため domain に置く。
export * from './audit/index.js';
// 🔴 T-11-01: テナント健全性の異常度スコアと `A-002` の並び順（docs/05 §5.7 / §6.9 API-A2 / `F-056 AC-2`）。
//    入力は件数・状態・日時だけ（内容を取らない）。`now` と閾値は引数で受け、重みだけを定数として持つ
//    （運用の並び順であり事業判断ではない）。材料を揃えるのは `packages/db/src/platform`、閾値の出所は `packages/config`。
export * from './health/index.js';
// 🔴 T-10-12: 削除予告（`tenant.closing-notify`。docs/05 §9.7 / `F-064 AC-10`）の判定 —— 2 段の期日（JST 暦日）/
//    未処理判定 / 🔴 配送済み判定（`tenant.purge-scan` / `tenant.purge` の enqueue・再評価条件）/ `dedupeKey` の規約。
//    起票する側（`apps/worker`）と配送確認を読む側（`packages/db`）が同じ 1 実装を見る。`MOCKED` を配送済みとみなすかは
//    引数で受ける（環境の判定は `packages/config` の `isAllMockEmailEnv`）。
export * from './retention/index.js';
// 🔴 T-10-09: 返却データ（`F-064 AC-5`。docs/05 §9.6 `export.generate` / §14.1）の CSV・ZIP エンコードとファイル契約。
//    二重境界の判定は持たない（`packages/db` が RLS で読んだ行を CSV にするだけ）。匿名候補のファイルは存在しない。
export * from './export/index.js';

export * from './project-search.js';
export * from './engineer-skill-years.js';
