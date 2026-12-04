// packages/db/src/schema-value-sets.ts
// T-02-01 code-reviewer 指摘 2: 「今回の migration に CHECK がある他の列挙も同様に突合対象に含める」。
// TenantRole（context.ts）/ TenantLifecycleState（@ses/domain）/ 環境種別（schema-enum-drift.test.ts が
// @ses/config の APP_ENV_KINDS から導出）以外に、20260903000000_tenant_users_boundary/migration.sql が
// 値集合の CHECK を持つ列（TwoFactorCredential.subjectType / TenantSendingDomain.state）には、
// これまで単一出所の TS 定数が無かった。ここに追加し、tests/static/schema-enum-drift.test.ts の
// 突合対象にする。
//
// 🔴 docs/05 §3.3 の対応する列（`two_factor_credentials.subject_type` / `tenant_sending_domains.state`）は
// いずれも Prisma の `enum` を使わず `String` + コメントで宣言されている（§3.1「列挙」規約）。

/** docs/05 §3.3 `TwoFactorCredential.subjectType`（TEXT + CHECK）。 */
export const TWO_FACTOR_SUBJECT_TYPES = ['USER', 'PLATFORM_USER'] as const;

export type TwoFactorSubjectType = (typeof TWO_FACTOR_SUBJECT_TYPES)[number];

/** docs/05 §3.3 `TenantSendingDomain.state`（TEXT + CHECK）。 */
export const TENANT_SENDING_DOMAIN_STATES = ['REGISTERED', 'PENDING', 'VERIFIED', 'FAILED'] as const;

export type TenantSendingDomainState = (typeof TENANT_SENDING_DOMAIN_STATES)[number];

// 🔴 T-02-02（docs/05 §3.4 / §3.5。docs/sprints/SP-02-schema-isolation.md）:
// 20260903010000_engineer_project_visibility_share/migration.sql が値集合の CHECK を持つ列。
// いずれも CLAUDE.md §4.2 の 5 状態機械には含まれない（遷移ロジックの無い単純な値集合）ため、
// packages/domain ではなくここに置く（TenantSendingDomainState 等と同じ扱い）。

/** docs/05 §3.4 `Engineer.availability`（TEXT + CHECK）。稼働中/待機予定/待機中/非稼働。 */
export const ENGINEER_AVAILABILITIES = ['WORKING', 'STANDBY_SCHEDULED', 'STANDBY', 'INACTIVE'] as const;

export type EngineerAvailability = (typeof ENGINEER_AVAILABILITIES)[number];

/** docs/05 §3.4 `RemoteMode`（TEXT + CHECK）。`engineers.remote_mode` / `projects.remote_mode` で共有する。 */
export const REMOTE_MODES = ['FULL_REMOTE', 'PARTIAL_REMOTE', 'ONSITE_ONLY'] as const;

export type RemoteMode = (typeof REMOTE_MODES)[number];

/**
 * ✅ 2026-12-02: `engineers.employment_type`（TEXT + CHECK）。自社人材管理の「所属区分」
 * （自社プロパー / 自社フリーランス）。
 */
export const ENGINEER_EMPLOYMENT_TYPES = ['PROPER', 'FREELANCE'] as const;

export type EngineerEmploymentType = (typeof ENGINEER_EMPLOYMENT_TYPES)[number];

/**
 * ✅ 2026-12-04（暫定: Issue #254）: `engineers.affiliation_kind`（TEXT + CHECK。既定 `OWN`）。自社台帳の人材の「所属」
 * （自社 / BP）。所属区分（`ENGINEER_EMPLOYMENT_TYPES`）とは独立した軸。
 */
export const ENGINEER_AFFILIATION_KINDS = ['OWN', 'BP'] as const;

export type EngineerAffiliationKind = (typeof ENGINEER_AFFILIATION_KINDS)[number];

/** ✅ 2026-12-04（暫定: Issue #254）: `engineers.commercial_tier`（商流 = 何社先。CHECK 1..5）。 */
export const ENGINEER_COMMERCIAL_TIER_MIN = 1;
export const ENGINEER_COMMERCIAL_TIER_MAX = 5;

/** ✅ 2026-12-02: 人材の性別（`engineers.gender` の CHECK と同じ値集合）。🔴 コピペ用サマリの【氏名】だけに使う。 */
export const ENGINEER_GENDERS = ['MALE', 'FEMALE', 'OTHER'] as const;
export type EngineerGender = (typeof ENGINEER_GENDERS)[number];

/** ✅ 2026-12-02: 「週○回まで出社可能」の回数の範囲（`engineers.office_days_per_week` の CHECK と同じ）。 */
export const OFFICE_DAYS_PER_WEEK_MIN = 1;
export const OFFICE_DAYS_PER_WEEK_MAX = 5;

/**
 * docs/05 §3.4 `ScanStatus`（TEXT + CHECK）。`skill_sheets.scan_status` / `file_scan_results.status`
 * で共有する。🔴 UNSUPPORTED は UNSCANNABLE に正規化する（docs/03 §3.4.3）。
 *
 * 🔴 **宣言の唯一の出所は `packages/domain`**（T-05-05）。ここは re-export である ——
 *    正規化する側（`packages/connectors`）と CHECK を持つ側（本パッケージ）は相互に依存できず
 *    （`CLAUDE.md` §2.1）、共有点が domain しか無い（`RecipientClass` と同じ整理）。
 *    `tests/static/schema-enum-drift.test.ts` は引き続き `@ses/db` の名前で突合する。
 */
export { SCAN_STATUSES } from '@ses/domain';
export type { ScanStatus } from '@ses/domain';

/** docs/05 §3.4 `SkillAlias.status`（TEXT + CHECK）。 */
export const SKILL_ALIAS_STATUSES = ['PROPOSED', 'ACCEPTED', 'REJECTED'] as const;

export type SkillAliasStatus = (typeof SKILL_ALIAS_STATUSES)[number];

/** docs/05 §3.4 `SkillAlias.origin`（TEXT + CHECK）。AI は skill-normalizer ロールが起票する。 */
export const SKILL_ALIAS_ORIGINS = ['HUMAN', 'AI'] as const;

export type SkillAliasOrigin = (typeof SKILL_ALIAS_ORIGINS)[number];

/** docs/05 §3.4 `EngineerSkill.source`（TEXT + CHECK）。 */
export const ENGINEER_SKILL_SOURCES = ['MANUAL', 'EXTRACTED'] as const;

export type EngineerSkillSource = (typeof ENGINEER_SKILL_SOURCES)[number];

/**
 * docs/05 §3.4 `EngineerCareer.source`（TEXT + CHECK。T-09-12）。手入力 / `sheet-parser` の抽出を採用。
 * 🔴 `ENGINEER_SKILL_SOURCES` と同じ値だが**別の列挙**として持つ（列ごとに CHECK があり、
 *    片方だけ値が増える変更〔例: 経歴にだけ `IMPORTED`〕を型で区別できるようにする）。
 */
export const ENGINEER_CAREER_SOURCES = ['MANUAL', 'EXTRACTED'] as const;

export type EngineerCareerSource = (typeof ENGINEER_CAREER_SOURCES)[number];

/** docs/05 §3.4 `SkillSheetExtraction.status`（TEXT + CHECK）。 */
export const SKILL_SHEET_EXTRACTION_STATUSES = [
  'PENDING_REVIEW',
  'APPLIED',
  'REJECTED',
  'FAILED',
] as const;

export type SkillSheetExtractionStatus = (typeof SKILL_SHEET_EXTRACTION_STATUSES)[number];

/**
 * docs/05 §3.5 `Project.status`（TEXT + CHECK）。**募集中 / 終了の 2 値**。
 *
 * ✅✅ 🔴 **2026-10-16（人間の明示指示。[Issue #98](https://github.com/Festal-KM/SES-Platform/issues/98)
 *    の回答「募集中と終了の二つだけでよい」）: 3 値（`OPEN` / `FILLED` / `SUCCESSOR_WANTED`）から
 *    2 値にした。** 既存データの移送は migration `20261016000000_project_status_two_values`:
 *
 *      `SUCCESSOR_WANTED`（後任募集） → `OPEN`   … **まだ募集している**ので募集中に入る
 *      `FILLED`（充足）               → `CLOSED` … **もう募集していない**
 *
 * 🔴 **`後任募集` という区分が画面から消えるが、`F-045` の還流（`CLAUDE.md` §1.3 の ⑥ → ①）は
 *    1 行も壊れていない** —— 還流で起こした案件は `originAssignmentId`（生成元の `Assignment`）を
 *    持ち続け、**その案件が後任募集であるという事実は列に残る**。消えたのは「状態として区別して
 *    色を付けること」だけである。🔴 **区別が要る日が来たら `originAssignmentId` から導出する**
 *    （状態を 3 つ目に増やして戻さない。増やすのは人間の判断事項である）。
 * ⚠️ `充足` を `終了` に畳むのは、2 値では「もう募集していない」が 1 つしか無いためである
 *    （`充足`（枠は埋まった）と `終了`（案件そのものが終わった）は本来別の事実だが、
 *    人間の指示が「二つだけでよい」であり、営業の判断に要るのは**出せるか出せないか**である）。
 */
export const PROJECT_STATUSES = ['OPEN', 'CLOSED'] as const;

/**
 * ✅✅ **案件のカテゴリ**（2026-10-16。人間の明示指示「これちゃんと参考にして、検索部分修正してよ」
 * + 受領モック `デザインモック/自社案件管理_案件一覧.png` の絞り込み 2 行目）。
 *
 * 🔴 **[Issue #113](https://github.com/Festal-KM/SES-Platform/issues/113)「設計から改訂して」が
 *    列を足す承認である**（モックの 4 つのうち、カテゴリ / 案件区分 / 並行可否は DB 列が無く、
 *    「設計から改訂して」との回答を得ていた）。
 * ~~🔴 **値はモックの 7 つそのものである**~~ → ✅ 2026-11-01 に人間の指示で 12 値にした（下）。
 *    🔴 **勝手に増やさない**（値は人間の指示で決める）。
 * 🔴 **`null` を許す**（未分類の案件が既に在る）。画面は「未設定」と出し、空文字で埋めない。
 */
export const PROJECT_CATEGORIES = [
  // ✅✅ 2026-11-01（人間の明示指示「カテゴリのリスト値を下記に変更」）: 7 値 → 12 値。
  //    🔴 **並びは画面の選択肢の順そのもの**（指示の順）。意味が変わらない 4 値はコードを据え置き、
  //    旧 INFRA → CLOUD / AI・DATA → DATA_AI に移送した（migration `20261101000000`）。
  'PM_PMO',
  'BACKEND',
  'FRONTEND',
  'CLOUD',
  'NETWORK',
  'ON_PREMISES',
  'DATA_AI',
  'SECURITY',
  'OPERATIONS',
  'HELPDESK',
  'SALES',
  'OTHER',
] as const;

export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

/**
 * 🔴 **廃止した旧カテゴリ → 移送先**（2026-11-01。migration `20261101000000` と同じ写像）。
 *    古い URL・保存した検索条件に旧値が残っていても、検索を 400 にせず移送先として読むためだけに使う。
 *    🔴 書き込み（登録・編集）では受け取らない（新しい行に旧値を作らない）。
 */
export const LEGACY_PROJECT_CATEGORY_MAP: Readonly<Record<string, ProjectCategory>> = {
  INFRA: 'CLOUD',
  AI: 'DATA_AI',
  DATA: 'DATA_AI',
};

/** 旧値を移送先に読み替える。未知の値はそのまま返す（判定は呼び手の検証に任せる）。 */
export function normalizeLegacyProjectCategory(value: string): string {
  return LEGACY_PROJECT_CATEGORY_MAP[value] ?? value;
}

/**
 * ✅✅ **案件区分**（2026-10-16。受領モックの絞り込み「案件区分: 自社案件 / パートナー案件」）。
 *
 * 🔴 **これは「どこから来た案件か」の分類であって、所有者ではない。** 行は従来どおり
 *    テナント（ホスト）のものであり、**RLS も越境経路も 1 つも変わらない**
 *    （`CLAUDE.md` §3.1。パートナーが持ち込んだ案件を別の経路で読ませる話ではない）。
 * 🔴 **既定は `OWN`** —— 既存の行はすべて自社案件である（移送で埋める）。
 */
export const PROJECT_SOURCE_KINDS = ['OWN', 'PARTNER'] as const;

export type ProjectSourceKind = (typeof PROJECT_SOURCE_KINDS)[number];

export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

/**
 * docs/05 §3.5 `ProjectRequirement.kind`（TEXT + CHECK）。🔴 F-013 AC-1: 必須（MUST）/ 尚可（NICE）を
 * 別区分として保持する。MUST は F-029 の足切りと F-020 整合層の照合対象。
 */
export const REQUIREMENT_KINDS = ['MUST', 'NICE'] as const;

export type RequirementKind = (typeof REQUIREMENT_KINDS)[number];

/**
 * 🔴 T-12-10（docs/05 §3.5 / §3.6。migration 20261001000000）。3 つとも**宣言の唯一の出所は
 *    `packages/domain`** であり（`GATE_TARGET_TYPES` と同じ整理）、ここは re-export である ——
 *    公開の状態の導出（`deriveProjectPublishState`）と CHECK を持つ側（本パッケージ）と
 *    画面（`apps/web`）が同じ値集合を要るのに、`packages/domain` しか共有点が無い。
 *    `tests/static/schema-enum-drift.test.ts` は引き続き `@ses/db` の名前で CHECK と突合する。
 */
export {
  PROJECT_PUBLISH_REQUEST_KINDS,
  PROJECT_PUBLISH_RUN_TRIGGERS,
  PROJECT_VISIBILITY_REVOKE_REASONS,
} from '@ses/domain';
export type {
  ProjectPublishRequestKind,
  ProjectPublishRunTrigger,
  ProjectVisibilityRevokeReason,
} from '@ses/domain';

// 🔴 T-02-03（docs/05 §3.6。docs/sprints/SP-02-schema-isolation.md）:
// 20260903020000_proposal_request_gate/migration.sql が値集合の CHECK を持つ列。
// ProposalState / ProposalRequestState は CLAUDE.md §4.2 の状態機械であり、単一の出所は
// 既存の @ses/domain（PROPOSAL_STATES / PROPOSAL_REQUEST_STATES。T-01-07 から既存）のため、
// ここには置かない。以下はいずれも状態機械ではない単純な値集合。

/**
 * docs/05 §3.6 `ReviewGate.targetType`（TEXT + CHECK）。テナント外へ共有される 5 種。
 * 🔴 `CONTRACT_DOCUMENT` を含む（契約書のゲート対象化。決定済み。Issue #15 / `BR-15`）。
 *
 * 🔴 **宣言の唯一の出所は `packages/domain`**（T-07-06）。ここは re-export である ——
 *    パイプラインの入力型（`GateInput`。docs/05 §11.3）を組み立てる側（`packages/ai` /
 *    `apps/worker`）と CHECK を持つ側（本パッケージ）は相互に依存できず（`CLAUDE.md` §2.1）、
 *    共有点が domain しか無い（`ScanStatus` / `AI_ROLES` と同じ整理。docs/05 §7.9 ⑤）。
 *    `tests/static/schema-enum-drift.test.ts` は引き続き `@ses/db` の名前で突合する。
 */
export { GATE_TARGET_TYPES as REVIEW_GATE_TARGET_TYPES } from '@ses/domain';
export type { GateTargetType as ReviewGateTargetType } from '@ses/domain';

/**
 * docs/05 §3.6 `ReviewGate.execution`（TEXT + CHECK）。🔴 状態機械の状態ではなく実行の属性
 * （`P-A-16`。CLAUDE.md §4.2 の 5 状態機械に状態を 1 つも追加しない）。
 * 🔴 宣言の出所は `packages/domain`（上記と同じ理由）。
 */
export { GATE_EXECUTIONS as REVIEW_GATE_EXECUTIONS } from '@ses/domain';
export type { GateExecution as ReviewGateExecution } from '@ses/domain';

/**
 * docs/05 §3.6 `GateVerdict`（TEXT + CHECK）。`review_gates.pii_verdict` /
 * `.commerce_verdict` / `.consistency_verdict` で共有する。
 * 🔴 宣言の出所は `packages/domain`（T-07-05 で `gate/types.ts` に入った）。
 */
export { GATE_VERDICTS } from '@ses/domain';
export type { GateVerdict } from '@ses/domain';

/**
 * docs/05 §3.6 `GateLayer`。`review_gates.findings[].layer`（JSON）の値集合であり、
 * 独立した DB 列の CHECK ではない（`findings` は JSONB）。🔴 そのため
 * `tests/static/schema-enum-drift.test.ts` の突合対象には含めない。
 * 🔴 宣言の出所は `packages/domain`（同上）。
 */
export { GATE_LAYERS } from '@ses/domain';
export type { GateLayer } from '@ses/domain';

/** docs/05 §3.6 `ProposalEvent.kind`（TEXT + CHECK）。 */
export const PROPOSAL_EVENT_KINDS = ['STATE', 'NOTE', 'ATTACHMENT'] as const;

export type ProposalEventKind = (typeof PROPOSAL_EVENT_KINDS)[number];

// 🔴 T-02-04（docs/05 §3.7。docs/sprints/SP-02-schema-isolation.md）:
// 20260903030000_chat_contract_assignment/migration.sql が値集合の CHECK を持つ列。
// AssignmentState（5 状態）/ ContractState（7 状態）は CLAUDE.md §4.2 の状態機械であり、
// 単一の出所は既存の @ses/domain（ASSIGNMENT_STATES / CONTRACT_STATES。T-01-07 から既存）のため、
// ここには置かない。以下はいずれも状態機械ではない単純な値集合。ScanStatus は §3.4 で定義済みの
// SCAN_STATUSES を messages.attachment_scan_status / contract_documents.scan_status /
// contract_templates.scan_status で共有する（新規定義しない）。

/** docs/05 §3.7 `ChatThread.kind`（TEXT + CHECK）。 */
// ✅ 2026-10-16（#128）: DM（1 対 1）と GROUP（選んだ人）を足した（migration 20261016050000）。
export const CHAT_THREAD_KINDS = ['PROJECT', 'COMPANY', 'DM', 'GROUP'] as const;

export type ChatThreadKind = (typeof CHAT_THREAD_KINDS)[number];

/** docs/05 §3.7 `ContractKind`（TEXT + CHECK）。`contracts.kind` / `contract_templates.kind` で共有する。 */
export const CONTRACT_KINDS = ['NDA', 'MASTER', 'INDIVIDUAL'] as const;

export type ContractKind = (typeof CONTRACT_KINDS)[number];

/** docs/05 §3.7 `ContractDocument.externalProvider`（TEXT + CHECK。nullable。BYO 接続。決定済み Issue #11）。 */
export const CONTRACT_DOCUMENT_EXTERNAL_PROVIDERS = ['docusign', 'cloudsign', 'mock'] as const;

export type ContractDocumentExternalProvider = (typeof CONTRACT_DOCUMENT_EXTERNAL_PROVIDERS)[number];

/** docs/05 §3.7 `ContractDocument.sentVia`（TEXT + CHECK。nullable）。F-047 処理⑧の送付手段。 */
export const CONTRACT_DOCUMENT_SENT_VIAS = ['ESIGN', 'EMAIL'] as const;

export type ContractDocumentSentVia = (typeof CONTRACT_DOCUMENT_SENT_VIAS)[number];

/** docs/05 §3.7 `Order.paymentState`（TEXT + CHECK）。 */
export const ORDER_PAYMENT_STATES = ['UNPAID', 'PAID'] as const;

export type OrderPaymentState = (typeof ORDER_PAYMENT_STATES)[number];

/** docs/05 §3.7 `ExtensionReview.decision`（TEXT + CHECK。nullable）。 */
export const EXTENSION_REVIEW_DECISIONS = ['EXTEND', 'END', 'REPRICE'] as const;

export type ExtensionReviewDecision = (typeof EXTENSION_REVIEW_DECISIONS)[number];

// 🔴 T-02-05（docs/05 §3.8 / §3.9 / §3.10。docs/sprints/SP-02-schema-isolation.md）:
// 20260903040000_cross_cutting_platform/migration.sql が値集合の CHECK を持つ列。
// TenantLifecycleState 等の 5 状態機械はこのタスクの対象に含まれない（横断・外部連携・
// 管理平面の表のみ）。以下はいずれも状態機械ではない単純な値集合。

/** docs/05 §3.8 `Task.kind`（TEXT + CHECK）。 */
export const TASK_KINDS = ['EXTENSION_REVIEW', 'INTERVIEW', 'CONTRACT_PENDING'] as const;

export type TaskKind = (typeof TASK_KINDS)[number];

/** docs/05 §3.8 `Task.state`（TEXT + CHECK）。🔴 CLAUDE.md §4.2 の状態機械ではない単純な OPEN/DONE。 */
export const TASK_STATES = ['OPEN', 'DONE'] as const;

export type TaskState = (typeof TASK_STATES)[number];

/**
 * docs/05 §3.8 `AiUsage.role` / `.purpose` / `.failureKind`、§3.10 `TenantRoleModel.role` /
 * `TenantRoleApprovalMode.role`（いずれも TEXT + CHECK）。CLAUDE.md §12.2 の 6 ロール。
 *
 * 🔴 **宣言の唯一の出所は `packages/domain`**（T-07-01）。ここは re-export である ——
 *    ロールを実行する側（`packages/ai`）と CHECK を持つ側（本パッケージ）は相互に依存できず
 *    （`CLAUDE.md` §2.1。`packages/ai` → `@ses/db` は ESLint で禁止）、共有点が domain しか無い
 *    （`ScanStatus` / `RecipientClass` と同じ整理）。T-02-01 に置いた
 *    「`packages/ai` が実装されたときに解消すること」という申し送りの解消である。
 *    `tests/static/schema-enum-drift.test.ts` は引き続き `@ses/db` の名前で migration.sql と突合する。
 */
export {
  AI_ROLES,
  AI_USAGE_FAILURE_KINDS,
  AI_USAGE_PURPOSES,
  APPROVAL_MODE_CONFIGURABLE_ROLES,
  ROLE_PURPOSE,
} from '@ses/domain';
export type {
  AiRole,
  AiUsageFailureKind,
  AiUsagePurpose,
  ApprovalModeConfigurableRole,
} from '@ses/domain';

/** docs/05 §3.8 `AuditLog.actorKind`（TEXT + CHECK）。 */
export const AUDIT_ACTOR_KINDS = ['USER', 'PLATFORM_USER', 'SYSTEM'] as const;

export type AuditActorKind = (typeof AUDIT_ACTOR_KINDS)[number];

/** docs/05 §3.8 `AuditLog.deviceKind`（TEXT + CHECK。nullable）。CLAUDE.md §13 のデバイス階層と対応。 */
export const AUDIT_DEVICE_KINDS = ['desktop', 'mobile', 'tablet', 'api'] as const;

export type AuditDeviceKind = (typeof AUDIT_DEVICE_KINDS)[number];

/** docs/05 §3.8 `UsageCounter.periodKind`（TEXT + CHECK）。 */
export const USAGE_COUNTER_PERIOD_KINDS = ['DAY', 'MONTH'] as const;

export type UsageCounterPeriodKind = (typeof USAGE_COUNTER_PERIOD_KINDS)[number];

/**
 * docs/05 §3.8 `UsageCounter.metric`（TEXT + CHECK）。🔴 `AI_UNIT_*` は利用者向け件数
 * （`docs/03` §7.6.1。`MONTH` のみ）。金額と独立に加算し、`AiUsage` の行数から数え直さない（§7.6）。
 */
export const USAGE_COUNTER_METRICS = [
  'AI_COST_USD',
  'EMAIL_COUNT',
  'STORAGE_BYTES',
  'SEAT_COUNT',
  'ESIGN_REQUESTS',
  'AI_UNIT_SHEET_PARSE',
  'AI_UNIT_MATCH_RATIONALE',
  'AI_UNIT_PROPOSAL_DRAFT',
  'AI_UNIT_RENEWAL_SUMMARY',
] as const;

export type UsageCounterMetric = (typeof USAGE_COUNTER_METRICS)[number];

/**
 * T-10-02 `UsageMeasurementFinding.kind`（TEXT + CHECK。migration 20260919000000）。
 * `GAP_MISSING` / `GAP_MISMATCH` は `usage.gap-check`、`STORAGE_DIVERGENCE` は `usage.storage-reconcile` が書く
 * （docs/05 §9.8 / §16.5「計測欠測」）。`metric` / `periodKind` は `usage_counters` と同じ値集合を共有する。
 */
export const USAGE_MEASUREMENT_FINDING_KINDS = ['GAP_MISSING', 'GAP_MISMATCH', 'STORAGE_DIVERGENCE'] as const;

export type UsageMeasurementFindingKind = (typeof USAGE_MEASUREMENT_FINDING_KINDS)[number];

/** docs/05 §3.9 `TenantEsignConnection.provider`。`ContractDocument.externalProvider` と同じ値集合
 * を共有するため、`CONTRACT_DOCUMENT_EXTERNAL_PROVIDERS` をそのまま使う（新規定義しない）。 */

/** docs/05 §3.9 `TenantEsignConnection.signingOrderDefault`（TEXT + CHECK）。docs/03 §3.1.10。 */
export const ESIGN_SIGNING_ORDERS = ['HOST_FIRST', 'PARALLEL'] as const;

export type EsignSigningOrder = (typeof ESIGN_SIGNING_ORDERS)[number];

/**
 * docs/05 §3.9 `SendAttempt.entityType`（TEXT + CHECK）。🔴 docs/03 §4.7。冪等性の中核。
 *
 * 🔴 **宣言の唯一の出所は `packages/domain`**（T-09-05。`packages/domain/src/idempotency.ts` の
 *    `SEND_ENTITY_TYPES`）。ここは re-export である —— `idempotencyKey()` を持つ側（domain）と
 *    必須引数に取る側（`packages/connectors`）と CHECK を持つ側（本パッケージ）が同じ 1 つの値集合を
 *    見る（`ScanStatus` / `RecipientClass` と同じ整理）。
 *    `tests/static/schema-enum-drift.test.ts` は `@ses/db` の名前と domain の名前の両方で migration.sql と突合する。
 */
export { SEND_ENTITY_TYPES as SEND_ATTEMPT_ENTITY_TYPES } from '@ses/domain';
export type { SendEntityType as SendAttemptEntityType } from '@ses/domain';

/** docs/05 §3.9 `SendAttempt.status`（TEXT + CHECK）。 */
export const SEND_ATTEMPT_STATUSES = ['RESERVED', 'SUCCEEDED', 'FAILED', 'UNKNOWN'] as const;

export type SendAttemptStatus = (typeof SEND_ATTEMPT_STATUSES)[number];

/**
 * docs/05 §10.4 `Proposal.sendHoldReasonKey` / `Contract.sendHoldReasonKey`（TEXT + CHECK。7 値。T-09-06 の
 * migration 20260923000000）。保留は状態ではなく属性（`CLAUDE.md` §4.2 に状態を足さない）。
 * 🔴 **宣言の唯一の出所は `packages/domain`**（`packages/domain/src/send/hold.ts`）。判定する側（`apps/worker` /
 *    `apps/web`）と CHECK を持つ側（本パッケージ）が同じ 1 つの値集合を見る。ここは re-export である。
 */
export { SEND_HOLD_REASON_KEYS } from '@ses/domain';
export type { SendHoldReasonKey } from '@ses/domain';

/** docs/05 §3.9 `EmailDispatch.recipientClass`（TEXT + CHECK）。 */
export const EMAIL_RECIPIENT_CLASSES = [
  'HOST_MEMBER',
  'PARTNER_MEMBER',
  'CLIENT',
  'ENGINEER',
  'PLATFORM',
] as const;

export type EmailRecipientClass = (typeof EMAIL_RECIPIENT_CLASSES)[number];

/**
 * docs/05 §3.9 `EmailDispatch.status`（TEXT + CHECK。7 値）。🔴 `HELD_*` は「失敗」ではない
 * （送信を 1 回も試みていない）。
 */
export const EMAIL_DISPATCH_STATUSES = [
  'QUEUED',
  'HELD_DOMAIN_UNVERIFIED',
  'HELD_PROVIDER_QUOTA',
  'SENT',
  'MOCKED',
  'FAILED',
  'SUPPRESSED',
] as const;

export type EmailDispatchStatus = (typeof EMAIL_DISPATCH_STATUSES)[number];

/** docs/05 §3.9 `EmailEvent.eventType`（TEXT + CHECK）。SES の実値（大文字小文字を含め正確に一致）。 */
export const EMAIL_EVENT_TYPES = ['Bounce', 'Complaint', 'Delivery', 'Reject', 'Delay'] as const;

export type EmailEventType = (typeof EMAIL_EVENT_TYPES)[number];

/** docs/05 §3.9 `WebhookDelivery.provider`（TEXT + CHECK）。 */
export const WEBHOOK_PROVIDERS = ['ses', 'guardduty', 'docusign', 'cloudsign', 'stripe'] as const;

export type WebhookProvider = (typeof WEBHOOK_PROVIDERS)[number];

/**
 * docs/05 §3.9 `DataExportRequest.kind`（TEXT + CHECK）。F-064 AC-5 / F-052。
 * 🔴 宣言の出所は `packages/domain`（T-12-18 ⑩。`S-041` の許可リストの閉集合と 1 実装にする。`GATE_VERDICTS` と同じ作法）。
 */
export { DATA_EXPORT_KINDS } from '@ses/domain';
export type { DataExportKind } from '@ses/domain';

/** docs/05 §3.9 `DataExportRequest.status`（TEXT + CHECK）。 */
export const DATA_EXPORT_STATUSES = ['QUEUED', 'RUNNING', 'READY', 'FAILED', 'EXPIRED'] as const;

export type DataExportStatus = (typeof DATA_EXPORT_STATUSES)[number];

/**
 * docs/05 §3.9 `TenantPurgeRun.cause`（TEXT + CHECK）。
 * 🔴 宣言の出所は `packages/domain`（T-12-18 ⑩。同上）。
 */
export { TENANT_PURGE_CAUSES } from '@ses/domain';
export type { TenantPurgeCause } from '@ses/domain';

/** docs/05 §3.9 `TenantPurgeRun.status`（TEXT + CHECK）。F-062 AC-7。 */
export const TENANT_PURGE_STATUSES = ['RUNNING', 'COMPLETED', 'FAILED'] as const;

export type TenantPurgeStatus = (typeof TENANT_PURGE_STATUSES)[number];

/** docs/05 §3.9 `SchedulerRun.status`（TEXT + CHECK）。 */
export const SCHEDULER_RUN_STATUSES = ['RUNNING', 'OK', 'FAILED'] as const;

export type SchedulerRunStatus = (typeof SCHEDULER_RUN_STATUSES)[number];

/** docs/05 §3.3 冒頭 `PlatformRole`（TEXT + CHECK）。CLAUDE.md §10.1。 */
export const PLATFORM_ROLES = ['PLATFORM_OWNER', 'PLATFORM_SUPPORT'] as const;

export type PlatformRole = (typeof PLATFORM_ROLES)[number];

/** docs/05 §3.10 `Subscription.billingState`（TEXT + CHECK）。 */
export const SUBSCRIPTION_BILLING_STATES = ['TRIAL', 'ACTIVE', 'SUSPENDED', 'CANCELED'] as const;

export type SubscriptionBillingState = (typeof SUBSCRIPTION_BILLING_STATES)[number];

/** docs/05 §3.10 `ImpersonationSession.endKind`（TEXT + CHECK。nullable）。F-060。 */
export const IMPERSONATION_END_KINDS = ['MANUAL', 'TIMEOUT', 'FORCED'] as const;

export type ImpersonationEndKind = (typeof IMPERSONATION_END_KINDS)[number];

/** docs/05 §3.10 `Announcement.kind`（TEXT + CHECK）。F-061。 */
export const ANNOUNCEMENT_KINDS = ['NOTICE', 'FEATURE_FLAG'] as const;

export type AnnouncementKind = (typeof ANNOUNCEMENT_KINDS)[number];

/** docs/05 §3.10 `TenantRoleApprovalMode.mode`（TEXT + CHECK）。docs/03 §4.20。 */
export const TENANT_ROLE_APPROVAL_MODE_VALUES = ['PER_ITEM', 'AUTO'] as const;

export type TenantRoleApprovalModeValue = (typeof TENANT_ROLE_APPROVAL_MODE_VALUES)[number];

/**
 * docs/05 §3.10 `TenantMatchWeight.factor`（TEXT + CHECK）。[Issue #3]
 * 事業判断で重みを外出しし、ハードコードしない。
 */
export const MATCH_WEIGHT_FACTORS = [
  'MUST',
  'START_DATE',
  'NICE',
  'LOCATION',
  'PRICE',
  'YEARS',
] as const;

export type MatchWeightFactor = (typeof MATCH_WEIGHT_FACTORS)[number];
