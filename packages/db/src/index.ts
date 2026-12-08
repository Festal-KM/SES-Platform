// packages/db/src/index.ts
// 🔴 主平面から使ってよいものだけを export する（docs/05 §2.1）。
//    生 PrismaClient / TenantDb 型 / 生 SQL の入口は export しない。
//
// 🔴 `import 'server-only'` は**意図的に追加していない**（T-04-06 Iteration 4 で検証済み）。
//    `server-only` は Next.js の `react-server` condition が無い環境（`apps/worker` の素の
//    Node 実行 / `vitest`）では常に throw する実装であり、追加すると `pnpm test:unit` が
//    `@ses/db` を import する 9 ファイルで即落ちた
//    （`apps/web/lib/api/guards.test.ts` 等。エラー: "This module cannot be imported from a
//    Client Component module."）。条件分岐やモックで無理に通さず、追加を見送った
//    （`packages/db/package.json` の依存宣言も外した）。クライアント混入の防御は
//    `tests/static/client-db-boundary.test.ts`（ソースの import グラフを静的に検査し、
//    `'use client'` から辿れる値 import に `@ses/db` が現れないことを固定する）が単独で担う。
export { configureTenantDb, disconnectTenantDb } from './client.js';
export type { TenantDbOptions } from './client.js';
// 🔴 T-03-07 / T-03-08: 管理平面の接続プール 2 本（docs/03 §4.3.3 / docs/05 §4.2）。
//    **主平面とは別の PrismaClient・別の DB ロール（app_platform / app_platform_write）**。
// 🔴 ここで export するのは**起動時の初期化と切断だけ**である。`withPlatformRead` /
//    `withPlatformWrite` は `@ses/db/platform` サブパスにあり、`@ses/db` からは到達できない
//    （主平面のコードから import できないことを ESLint で担保する。docs/03 申し送り 2）。
export {
  configurePlatformReadDb,
  configurePlatformWriteDb,
  disconnectPlatformReadDb,
  disconnectPlatformWriteDb,
} from './platform-client.js';
export type { PlatformReadDbOptions, PlatformWriteDbOptions } from './platform-client.js';
// 🔴 T-03-07: 運営者認証（F-055 / API-A1）。テナントの User とは別テーブル・別認証（BR-36）。
export {
  confirmPlatformTwoFactorEnrollment,
  consumePlatformRecoveryCode,
  loadPlatformUserFacts,
  PLATFORM_TWO_FACTOR_FAILED_AUDIT_ACTION,
  readPlatformTwoFactorCredential,
  readRecentPlatformTwoFactorFailures,
  recordPlatformAuditLog,
  startPlatformTwoFactorEnrollment,
  TWO_FACTOR_SUBJECT_TYPE_PLATFORM_USER,
  withPlatformAuthLookup,
} from './platform-auth.js';
export { projectPublicContent } from './project-public-content.js';
export type {
  PlatformAuthUser,
  PlatformIdentity,
  PlatformTwoFactorEnrollmentResult,
  PlatformUserFacts,
} from './platform-auth.js';
// 🔴 T-03-07: 運営者 ctx の唯一の生成器（2FA 未充足なら生成しない。F-055 AC-3）。
// 🔴 T-03-10: `PLATFORM_OWNER` 専用操作（API-A4 / A5。CLAUDE.md §10.1 / BR-44）のゲート。
export {
  PlatformRoleNotAllowedError,
  requirePlatformOwner,
  resolvePlatformCtx,
} from './platform-context.js';
export type {
  AuthenticatedPlatformCtx,
  PlatformOwnerCtx,
  PlatformSession,
} from './platform-context.js';
export {
  HostOnlyContextError,
  PartnerScopeTargetError,
  requireHost,
  requiresTwoFactor,
  resolveTenantCtx,
  // 🔴 T-03-10: ジョブ文脈（docs/05 §9.2）。**`apps/web` から呼ばない**
  //    （呼び出し元の限定は tests/static/auth-db-callers.test.ts が走査する）。
  SYSTEM_ACTOR_ID,
  systemTenantCtx,
  TENANT_ROLES,
  // 🔴 T-03-02: 2 要素認証のゲート（docs/05 §6.2 / F-003 AC-2 / BR-30）。
  // ✅ 2026-10-16（人間の明示指示）: 2FA の方針（既定 ENFORCED）。
  TWO_FACTOR_POLICIES,
  TWO_FACTOR_REQUIRED_ROLES,
  TWO_FACTOR_REQUIREMENT_REASONS,
  TWO_FACTOR_SESSION_STATES,
  TwoFactorRequiredError,
  twoFactorSessionState,
} from './context.js';
// 🔴 T-03-01: ロール / テナント状態を DB で確定する唯一の関数（docs/05 §4.3 / F-003 AC-1）。
//    セッション（JWT）に書かれたロールを信じる実装を apps/web 側で書けないようにするために、
//    「認証で確定した分離キー → DB のロール」の写像を packages/db に閉じる。
export { loadTenantMembership } from './auth-context.js';
export type { TenantIdentity, TenantMembershipFacts } from './auth-context.js';
// 🔴 T-03-01: AuditLog の書き込み（docs/05 §16.1 / F-005）。行の組み立てはここが唯一の出所。
// 🔴 T-03-05: recordAuditLog は withApiRoute の audit オプションが使う ctx 版（§16.1）。
export { AuditLogWriteError, recordAuditLog, recordAuthAuditLog, writeAuditLog } from './audit.js';
export type { AuditLogEntry, AuditLogWriter, AuditSummary } from './audit.js';
export type {
  AuthenticatedTenantCtx,
  DeviceKind,
  HostTenantCtx,
  JobIdentity,
  MainSession,
  RequestMeta,
  SystemTenantCtx,
  TenantLifecycleState,
  TenantRole,
  // ✅ 2026-10-16: 2FA の方針（既定 ENFORCED。demo だけ SETUP_RELAXED）。
  TwoFactorPolicy,
  TwoFactorRequiredRole,
  TwoFactorRequirementReason,
  TwoFactorSessionState,
} from './context.js';
// 🔴 T-03-02: 秘匿値の暗号化（docs/05 §8.6 / docs/03 §4.4 / BR-25）。**この経路以外で暗号化しない。**
export { configureTokenEncryption, EncryptedString, TokenEncryptionError } from './crypto.js';
export type { EncryptionAad, TokenEncryptionOptions } from './crypto.js';
// 🔴 T-03-02: TwoFactorCredential（docs/05 §6.3 #2 #3）。RLS の C7 SELF により本人の行のみ。
export {
  confirmTwoFactorEnrollment,
  consumeRecoveryCode,
  readRecentTwoFactorFailures,
  readTwoFactorCredential,
  startTwoFactorEnrollment,
  TWO_FACTOR_FAILED_AUDIT_ACTION,
  TWO_FACTOR_SUBJECT_TYPE_USER,
} from './two-factor.js';
export type {
  TwoFactorCredentialRow,
  TwoFactorEnrollmentInput,
  TwoFactorEnrollmentResult,
} from './two-factor.js';
export {
  AI_ROLES,
  AI_USAGE_FAILURE_KINDS,
  AI_USAGE_PURPOSES,
  ANNOUNCEMENT_KINDS,
  APPROVAL_MODE_CONFIGURABLE_ROLES,
  AUDIT_ACTOR_KINDS,
  AUDIT_DEVICE_KINDS,
  CHAT_THREAD_KINDS,
  CONTRACT_DOCUMENT_EXTERNAL_PROVIDERS,
  CONTRACT_DOCUMENT_SENT_VIAS,
  CONTRACT_KINDS,
  DATA_EXPORT_KINDS,
  DATA_EXPORT_STATUSES,
  EMAIL_DISPATCH_STATUSES,
  EMAIL_EVENT_TYPES,
  EMAIL_RECIPIENT_CLASSES,
  ENGINEER_AVAILABILITIES,
  ENGINEER_CAREER_SOURCES,
  ENGINEER_SKILL_SOURCES,
  ESIGN_SIGNING_ORDERS,
  EXTENSION_REVIEW_DECISIONS,
  GATE_LAYERS,
  GATE_VERDICTS,
  IMPERSONATION_END_KINDS,
  MATCH_WEIGHT_FACTORS,
  ORDER_PAYMENT_STATES,
  PLATFORM_ROLES,
  // 🔴 T-12-10: 公開後の再検査と自動解除の値集合（docs/05 §3.5 / §3.6。宣言は `packages/domain`）。
  // ✅ 2026-10-16（Issue #113 の「設計から改訂して」+ 受領モック）: カテゴリ / 案件区分。
  PROJECT_CATEGORIES,
  LEGACY_PROJECT_CATEGORY_MAP,
  normalizeLegacyProjectCategory,
  PROJECT_PUBLISH_REQUEST_KINDS,
  PROJECT_PUBLISH_RUN_TRIGGERS,
  PROJECT_SOURCE_KINDS,
  PROJECT_STATUSES,
  PROJECT_VISIBILITY_REVOKE_REASONS,
  PROPOSAL_EVENT_KINDS,
  REMOTE_MODES,
  ENGINEER_EMPLOYMENT_TYPES,
  ENGINEER_AFFILIATION_KINDS,
  ENGINEER_COMMERCIAL_TIER_MIN,
  ENGINEER_COMMERCIAL_TIER_MAX,
  ENGINEER_GENDERS,
  OFFICE_DAYS_PER_WEEK_MIN,
  OFFICE_DAYS_PER_WEEK_MAX,
  REQUIREMENT_KINDS,
  REVIEW_GATE_EXECUTIONS,
  REVIEW_GATE_TARGET_TYPES,
  SCAN_STATUSES,
  SCHEDULER_RUN_STATUSES,
  SEND_ATTEMPT_ENTITY_TYPES,
  SEND_ATTEMPT_STATUSES,
  SEND_HOLD_REASON_KEYS,
  SKILL_ALIAS_ORIGINS,
  SKILL_ALIAS_STATUSES,
  SKILL_SHEET_EXTRACTION_STATUSES,
  SUBSCRIPTION_BILLING_STATES,
  TASK_KINDS,
  TASK_STATES,
  TENANT_PURGE_CAUSES,
  TENANT_PURGE_STATUSES,
  TENANT_ROLE_APPROVAL_MODE_VALUES,
  TENANT_SENDING_DOMAIN_STATES,
  TWO_FACTOR_SUBJECT_TYPES,
  USAGE_COUNTER_METRICS,
  USAGE_COUNTER_PERIOD_KINDS,
  USAGE_MEASUREMENT_FINDING_KINDS,
  WEBHOOK_PROVIDERS,
} from './schema-value-sets.js';
export type {
  AiRole,
  AiUsageFailureKind,
  AiUsagePurpose,
  AnnouncementKind,
  ApprovalModeConfigurableRole,
  AuditActorKind,
  AuditDeviceKind,
  ChatThreadKind,
  ContractDocumentExternalProvider,
  ContractDocumentSentVia,
  ContractKind,
  DataExportKind,
  DataExportStatus,
  EmailDispatchStatus,
  EmailEventType,
  EmailRecipientClass,
  EngineerAvailability,
  EngineerCareerSource,
  EngineerSkillSource,
  EsignSigningOrder,
  ExtensionReviewDecision,
  GateLayer,
  GateVerdict,
  ImpersonationEndKind,
  MatchWeightFactor,
  OrderPaymentState,
  PlatformRole,
  // 🔴 T-12-10。
  ProjectPublishRequestKind,
  ProjectPublishRunTrigger,
  ProjectCategory,
  ProjectSourceKind,
  ProjectStatus,
  ProjectVisibilityRevokeReason,
  ProposalEventKind,
  RemoteMode,
  EngineerEmploymentType,
  EngineerAffiliationKind,
  EngineerGender,
  RequirementKind,
  ReviewGateExecution,
  ReviewGateTargetType,
  ScanStatus,
  SchedulerRunStatus,
  SendAttemptEntityType,
  SendAttemptStatus,
  SendHoldReasonKey,
  SkillAliasOrigin,
  SkillAliasStatus,
  SkillSheetExtractionStatus,
  SubscriptionBillingState,
  TaskKind,
  TaskState,
  TenantPurgeCause,
  TenantPurgeStatus,
  TenantRoleApprovalModeValue,
  TenantSendingDomainState,
  TwoFactorSubjectType,
  UsageCounterMetric,
  UsageCounterPeriodKind,
  UsageMeasurementFindingKind,
  WebhookProvider,
} from './schema-value-sets.js';
export {
  CrossTenantWriteError,
  PARTNER_BASE_TABLE_MODELS,
  PARTNER_VIEW_MODELS,
  PartnerBaseTableAccessError,
  PartnerViewWriteError,
  ReadOnlyModelWriteError,
  TENANT_SCOPE_EXCLUDED_MODELS,
  TENANT_SCOPE_STRATEGY_DECLARATIONS,
  TENANT_SCOPE_SYSTEM_ONLY_MODELS,
  SystemOnlyModelAccessError,
  TenantRelationWriteError,
  UnscopedOperationError,
} from './scope-injection.js';
export type { TenantScopeStrategyKind } from './scope-injection.js';
// 🔴 テナント文脈を持たない経路（docs/05 §4.4.2）。この 5 本以外を作らない。
export {
  withAuthLookup,
  withInvitationAccept,
  withInvitationToken,
  withPasswordResetConfirm,
  withPasswordResetIssue,
} from './row-context.js';
export type {
  AuthLookupUser,
  InvitationAcceptInput,
  InvitationRow,
  InvitationTokenRow,
  PasswordResetConfirmInput,
  PasswordResetIssueInput,
} from './row-context.js';
export {
  TransactionSerializationError,
  withHostTenant,
  withPartnerScope,
  withSystemScope,
  withTenant,
} from './with-tenant.js';
// 🔴 T-08-03: 共有スコープ読み取り（越境経路 4 の DB 側実装。docs/05 §4.5 / P-A-14）。
//    🔴 **「越境して読む」関数を他に作らない。** `app.shared_scope = 'on'` を立てられるのは
//    `withSharedCandidateScope` だけであり、`apps/**` からの named import は
//    `eslint.config.mjs` が禁じ、参照元は `tests/static/auth-db-callers.test.ts` が固定する。
export {
  PROPOSAL_REQUEST_AUDIT_ACTION_CREATE,
  ProposalRequestDuplicateError,
  SharedCandidateProjectNotFoundError,
  withSharedCandidateScope,
} from './shared-candidate.js';
export type {
  AnonymousCandidateRow,
  IssueProposalRequestInput,
  IssueProposalRequestResult,
  SharedCandidateDb,
  SharedCandidateDecimal,
  SharedCandidateQuery,
  SharedCandidateSkill,
  SharedCandidateSource,
} from './shared-candidate.js';
export type {
  TenantTransactionIsolationLevel,
  TenantTransactionOptions,
} from './with-tenant.js';
// 🔴 T-08-07: `Proposal(DRAFT)` + `EngineerSnapshot`（凍結）を作る唯一の経路（docs/05 §3.6 / §6.5
//    「T-08-07 の決着」/ `F-019`）。#33（応諾）と #36（SP-09）が**同じ 1 実装**を通る。
//    凍結を迂回した `proposals` の INSERT は `packages/db` の外からは書けない。
export {
  createProposalDraft,
  ENGINEER_CAREER_ORDER_BY,
  PROPOSAL_AUDIT_ACTION_CREATE,
  // 🔴 T-09-09: `AuditLog.targetType`（提案）の 1 定数。✅ T-12-13 ①で書き込み側を全部ここに寄せ、既存行を migration 20260929000000 で移した。
  PROPOSAL_AUDIT_TARGET_TYPE,
  ProposalDraftEngineerNotFoundError,
} from './proposal-draft.js';
export type {
  FrozenCareer,
  ProposalDraftInput,
  ProposalDraftRecipient,
  ProposalDraftResult,
  ProposalDraftTerms,
  ProposalDraftWriter,
} from './proposal-draft.js';
// 🔴 T-09-03: 提案の承認（`APPROVAL_PENDING → APPROVED`）の唯一の実装（docs/05 §6.5 #41 / §10.3 / §11.5 手順 3 /
//    §11.6）。#41（人間）と `gate.run` の自動承認が**同じ 1 実装**を通る。ハッシュ一致 + 3 層 PASS の EXISTS を
//    条件に含む CAS は生 SQL であり、`packages/db` の外からゲート照合を迂回した承認を書けない。
// 🔴 T-09-04: 送信前判定（`readProposalGateFreshness`。docs/05 §10.2 ①-c / ②-b）と送信 CAS（`castProposalToSubmitting`。
//    §10.2 ③ / §11.5 手順 4）。承認 CAS と**同じ 1 つの SQL 述語**を使う。🔴 `castProposalToSubmitting` の引数は
//    `SystemTenantCtx`（送信ジョブだけが `SUBMITTING` に入れる。`apps/web/**` からの参照は静的テストが止める）。
//    `passedReviewGateExistsSql` 自体は export しない（`Prisma.Sql` を受ける入口は `packages/db` の内側にしか無い）。
export {
  approveProposal,
  castProposalToSubmitting,
  PROPOSAL_APPROVAL_NOTE_PREFIX,
  PROPOSAL_APPROVE_OPERATION,
  PROPOSAL_AUDIT_ACTION_APPROVE,
  readProposalGateFreshness,
} from './proposal-approval.js';
export type {
  ApproveProposalInput,
  CastProposalToSubmittingInput,
  ProposalApprovalActor,
  ProposalApprovalOutcome,
  ProposalGateFreshness,
  ProposalSubmittingCastOutcome,
} from './proposal-approval.js';
// 🔴 T-09-05: `SendAttempt` を書く唯一の経路（docs/05 §10.1 / §10.2 ④⑥ / §10.6 / docs/03 §4.7）。
//    `SendAttemptToken` を作れるのは `reserveSendAttempt`（`SystemTenantCtx` 限定）だけであり、
//    `attempt_seq` の採番（`nextSendAttemptSeq`）は人間の文脈（`HumanTenantCtx`）でしか呼べない。
//    呼び出し元の固定は `tests/static/auth-db-callers.test.ts`（`apps/web/**` に `reserveSendAttempt` /
//    `settleSendAttempt` が 0 件、`apps/worker/**` に `nextSendAttemptSeq` が 0 件）。
export {
  INITIAL_SEND_ATTEMPT_SEQ,
  listSendAttempts,
  nextSendAttemptSeq,
  readSendAttempt,
  reserveSendAttempt,
  SendAttemptConflictError,
  SendAttemptOriginError,
  settleSendAttempt,
} from './send.js';
export type {
  HumanTenantCtx,
  ReserveSendAttemptInput,
  SendAttemptOrigin,
  SendAttemptReservation,
  SendAttemptSettlement,
  SendAttemptSettlementOutcome,
  SendAttemptView,
  SendTarget,
  SettleSendAttemptInput,
} from './send.js';
// 🔴 T-09-06: `send.proposal`（docs/05 §10.2）が `proposals` を読む・保留する・確定する経路（§10.4 / §9.4 / §10.2 ⑥）。
//    保留は状態ではなく属性（`sendHoldReasonKey` / `sendHoldSince`）。`settleProposalSubmission` は `SendAttempt` の確定と
//    `SUBMITTING → SUBMITTED / SUBMIT_FAILED` を**1 トランザクション**で行う。呼び出し元は `apps/worker/src/jobs/send-proposal.ts` /
//    `send-hold-release.ts` と、#43（`holdProposalSend` の `DOMAIN_UNVERIFIED`）に限る（`tests/static/auth-db-callers.test.ts`）。
export {
  clearProposalSendHold,
  failProposalSubmissionWithoutAttempt,
  holdProposalSend,
  listHeldProposalSends,
  PROPOSAL_AUDIT_ACTION_SUBMIT,
  PROPOSAL_SEND_ENTITY_TYPE,
  // 🔴 T-09-09: `S-023` の履歴が「送信失敗（種別）」を描く接頭辞（書き手と同じ 1 定数）。
  PROPOSAL_SEND_FAILURE_NOTE_PREFIX,
  PROPOSAL_SEND_RESERVATION_CONFLICT,
  // 🔴 T-09-07: `SUBMITTING` 滞留の確定（docs/05 §10.6「T-09-07 の実装の決着」）。呼び出し元は
  //    `apps/worker/src/jobs/send-settle-unknown.ts` だけ（`tests/static/auth-db-callers.test.ts`）。
  PROPOSAL_SEND_SETTLE_STALL_DEFAULT_LIMIT,
  PROPOSAL_SEND_SETTLE_TIMEOUT,
  PROPOSAL_SEND_SETTLE_TIMEOUT_UNSENT,
  PROPOSAL_SUBMIT_OPERATIONS,
  readProposalForSend,
  resolveProposalSendResumeOrigin,
  settleProposalSubmission,
  settleStalledProposalSubmissions,
} from './proposal-send.js';
export type {
  HeldProposalSendRow,
  HoldProposalSendInput,
  HoldProposalSendOutcome,
  ProposalForSend,
  ProposalSendAttachmentRef,
  SettledStalledProposalSubmission,
  SettleProposalSubmissionInput,
  SettleProposalSubmissionOutcome,
  SettleStalledProposalSubmissionsInput,
  SettleStalledProposalSubmissionsOutcome,
} from './proposal-send.js';
// 🔴 T-08-07: 提案依頼の期限切れ（docs/05 §9.5 `proposal-request.expire`）。呼び出し元は
//    `apps/worker/src/jobs/proposal-request-expire.ts` のジョブ文脈だけである。
export {
  expireProposalRequests,
  PROPOSAL_REQUEST_AUDIT_ACTION_UPDATE,
  PROPOSAL_REQUEST_EXPIRE_DEFAULT_LIMIT,
  PROPOSAL_REQUEST_EXPIRE_OPERATION,
} from './proposal-request-expiry.js';
export type {
  ExpireProposalRequestsInput,
  ExpireProposalRequestsOutcome,
} from './proposal-request-expiry.js';
// 🔴 T-04-02: メール送信の単一経路の宛先分類（docs/05 §8.2）。**呼び出し側に自己申告させない。**
//    `platformRecipientClass`（分類外）はここから export しない（`@ses/db/platform` だけが出す）。
export { isAccountMailRecipientClass, resolveRecipientClass } from './recipient.js';
export type {
  AccountMailRecipientClass,
  OutsiderRecipientClass,
  RecipientClass,
  RecipientLookupDb,
  RecipientSubject,
  TenantRecipientClass,
} from './recipient.js';
// 🔴 T-04-03: EmailDispatch を書く唯一の経路（docs/05 §3.9 / §9.4）。
//    `dedupeKey` の UNIQUE と `QUEUED` からの CAS がここに閉じている＝迂回した INSERT が書けない。
export {
  closeHeldEmailDispatch,
  dispatchRecipientHash,
  dispatchTokenHashPrefix,
  EMAIL_DISPATCH_HOLD_STATUSES,
  EmailDispatchConflictError,
  emailDispatchDedupeKey,
  failEmailDispatch,
  holdEmailDispatch,
  listHeldEmailDispatches,
  markEmailDispatchMocked,
  markEmailDispatchSent,
  readEmailDailyCount,
  readEmailDispatch,
  requeueHeldEmailDispatch,
  reserveEmailDailyQuota,
  reserveEmailDispatch,
  suppressEmailDispatch,
} from './email-dispatch.js';
export type {
  EmailDispatchHoldStatus,
  EmailDispatchInput,
  EmailDispatchReservation,
  EmailDispatchRow,
  HeldEmailDispatchCloseReason,
  HeldEmailDispatchRow,
} from './email-dispatch.js';
// 🔴 T-04-05: 保留（`HELD_*`）に入った `account.mail` の復帰（docs/05 §8.3 / §9.4）。
//    平文トークンは残っていないため、復帰は**トークンの再発行**でしか行えない。
export { reissueHeldInvitationToken } from './account-mail-reissue.js';
export type { AccountMailReissueOutcome, InvitationReissueInput } from './account-mail-reissue.js';
// 🔴 T-04-05: 招待 / パスワード再設定トークンの平文とハッシュの対応（docs/05 §3.3 の列の契約）。
//    `apps/web`（発行）と `apps/worker`（再発行）が**同じ実装**を使うための唯一の出所。
export { generateSecretToken, hashSecretToken } from './tokens.js';
// 🔴 T-05-03: UUID v7 に埋め込まれた採番時刻の読み出し（docs/05 §16.5 と同じ読み替え）。
//    **作成時刻の列を持たない表**（`skill_aliases`。docs/05 §3.4）の「起票日」を出すために使う。
//    生成器（`uuidV7`）は export しない —— ID の採番は `@default(uuid(7))` と
//    `packages/db` の内部（`withPlatformWrite` 経路）だけの仕事である。
export { uuidV7TimeOf } from './uuid.js';
// 🔴 T-04-04: TenantSendingDomain（docs/05 §3.9 / §8.3 / docs/03 §3.2.7）を読み書きする唯一の経路。
//    `verifiedAt` が NULL の間、取引先へ届く送信は実行されない（`BR-51` / `F-001 AC-4`）。
export {
  applySendingDomainProvision,
  expireSendingDomain,
  listSendingDomains,
  listVerifiedSendingDomains,
  markSendingDomainVerified,
  readSendingDomain,
  registerSendingDomain,
  resolveVerifiedSendingDomain,
} from './tenant-sending-domain.js';
export type {
  SendingDomainRegistration,
  SendingDomainRow,
  VerifiedSendingDomainRow,
} from './tenant-sending-domain.js';
// 🔴 T-04-03: Webhook 受信（docs/05 §8.5）。C0 SYSTEM_ONLY の 2 表に触れる唯一の経路。
export {
  markWebhookDeliveryFailed,
  markWebhookDeliveryProcessed,
  readWebhookDelivery,
  recordEmailEvent,
  recordWebhookDelivery,
} from './webhook-delivery.js';
export type {
  EmailEventInput,
  JsonObject,
  JsonValue,
  WebhookDeliveryInput,
  WebhookDeliveryPayload,
  WebhookDeliveryRecord,
} from './webhook-delivery.js';
// 🔴 T-07-11: スケジュール実行の記録（docs/05 §9.1 / §4.4.2）。`scheduler_runs` は C0 であり、
//    書いてよいのは `runScheduled()`（`apps/worker/src/scheduler.ts`）だけである。
export { claimSchedulerRun, finishSchedulerRun } from './scheduler-run.js';
export type { SchedulerRunClaim } from './scheduler-run.js';
// 🔴 T-07-11: テナントファンアウトの母集団（docs/05 §9.1）。テナント文脈を持たずに
//    `tenants` を読む唯一の経路であり、返すのはテナント ID だけである。
export { listSchedulerFanoutTenants } from './scheduler-fanout.js';
// 🔴 T-03-10: UsageCounter の計測フック（CLAUDE.md §10.6 / F-026 / docs/05 §7.6 / §9.8）。
//    `usage_counters` を書いてよい唯一の経路（生 SQL の ON CONFLICT はここに閉じる）。
export {
  incrementUsageCounter,
  recordUsageCounterSnapshot,
  snapshotSeatCount,
} from './usage-counters.js';
export type {
  SeatSnapshotOptions,
  SeatSnapshotResult,
  UsageCounterValue,
  UsageCounterWrite,
} from './usage-counters.js';
// 🔴 T-05-04: ストレージ使用量（docs/05 §8.7 / §14.2 / docs/03 §4.5 / `F-011` / `F-027`）。
//    `UsageCounter(STORAGE_BYTES)` を読む・動かす唯一の経路であり、加算・減算は
//    `skill_sheets.storage_counted_at` の CAS が成立したときだけ起きる（冪等）。
export {
  accountSkillSheetStorage,
  readStorageBytesUsed,
  releaseSkillSheetStorage,
  // ✅ 2026-10-27: チャットの添付の送信（#51）の中で、テナントのストレージを直列にして読み・加算する（同じトランザクション）。
  //    減算は本人の削除（下）と解約の削除（tenant-purge.ts の内部）。
  lockTenantStorageForChatSend,
  accountChatAttachmentStorageInSend,
  // ✅ 2026-10-27（決定 A）: 本人の発言の削除で添付と計上を外す（論理削除と同じトランザクション）。
  releaseChatAttachmentOnDelete,
  type ReleasedChatAttachment,
} from './storage-usage.js';
export type { SkillSheetStorageInput, StorageAccountingOutcome } from './storage-usage.js';
// 🔴 T-10-02: 計測の突き合わせ・連続性の検査・検算・月次集計（docs/05 §9.8 / §5.9 / `F-026 AC-3`〜`AC-5`）。
//    判定と算出は `@ses/domain` の純粋関数であり、ここは材料を揃えて結果を書く側である。
//    🔴 `AI_UNIT_*`（件数）はどの関数も**読むだけ**で、数え直さない・書かない（docs/05 §9.8）。
export { rollupAiCostDay, rollupEmailMonth } from './usage-rollup.js';
export type { AiCostDayRollup, EmailMonthRollup } from './usage-rollup.js';
export { checkUsageGaps } from './usage-gap-check.js';
export type { UsageGapCheckInput, UsageGapCheckOutcome } from './usage-gap-check.js';
export { reconcileTenantStorage } from './usage-storage-reconcile.js';
export type { StorageReconcileOutcome } from './usage-storage-reconcile.js';
export { listMonthsToRollup, readSesTenantAssignment, rollupTenantMonthlyCost } from './tenant-monthly-cost.js';
export type { MonthlyCostRollupInput, MonthlyCostRollupOutcome, SesTenantAssignment } from './tenant-monthly-cost.js';
export type {
  UsageMeasurementFindingInput,
  UsageMeasurementFindingScope,
  UsageMeasurementFindingSync,
} from './usage-findings.js';
export { usagePeriodRange } from './usage-period.js';
export type { UsagePeriodRange } from './usage-period.js';
// 🔴 T-07-03: `AiUsage` の記録と利用者向け件数の加算（docs/05 §7.3 / §7.6 / §7.11 /
//    `F-026 AC-1` `AC-2` `AC-6`）。`packages/ai` の `AiUsageRecorder`（ポート）の実装本体であり、
//    アダプタは `apps/worker/src/ai/usage-recorder.ts` が持つ（`packages/db` は `@ses/ai` に
//    依存できないため、形の一致はそのアダプタのコンパイルが証明する）。
export { countAiUnit, recordAiUsage } from './ai-usage.js';
export type { AiUnitCountValues, AiUsageMaskHit, AiUsageRecordValues } from './ai-usage.js';
// 🔴 T-07-04: AI の 1 日コスト上限のガード（docs/05 §7.6 / §7.12 / docs/03 §4.5 / `F-027`）。
//    `packages/ai` の `AiCostGuard`（ポート）の実装本体であり、アダプタは
//    `apps/worker/src/ai/cost-guard.ts` が持つ。🔴 **予約に失敗したら LLM を呼ばない**。
export { probeAiCostHeadroom, readAiDailyCost, reserveAiCost, settleAiCost } from './ai-cost-guard.js';
export type {
  AiCostHeadroom,
  AiCostReservationOutcome,
  AiCostReserveInput,
  AiCostSettleInput,
  AiCostSettlement,
  AiDailyCost,
} from './ai-cost-guard.js';
// 🔴 T-07-06: 品質ゲートの結果の読み書き（docs/05 §3.6 / §9.3 / §11 / `F-020 AC-7`）。
//    保留（HELD）の upsert と完了 CAS がここに閉じている ＝ 迂回した INSERT で
//    「実行していないゲートを DONE として書く」ことが `packages/db` の外からはできない。
export {
  completeReviewGate,
  findCachedReviewGate,
  findPassedReviewGate,
  findPendingReviewGate,
  gateHoldTimestamps,
  holdReviewGate,
  // 🔴 T-07-10: `gate.hold-release` の走査（docs/05 §9.3）。読み取りのみで、行を書き換えない。
  listPendingReviewGates,
  // 🔴 T-12-14 ②: #40b（履歴。全行）。`readReviewGateResult`（#40）はこの結果から 1 行選ぶだけ（母集団は 1 実装）。
  listReviewGateResults,
  // 🔴 T-12-10: 同じ母集団を**開いているトランザクション**で読む版（案件の公開の状態が使う）。
  listReviewGateResultsIn,
  readReviewGateResult,
} from './review-gate.js';
export type { GateHoldTimestamps, ReviewGateResultRow } from './review-gate.js';
// 🔴 T-07-08: ゲート対象の内容のハッシュ（docs/05 §11.5）の唯一の出所。
//    #37（内容の更新）・#39（レビュー依頼）・承認 CAS（#41）が**同じ 1 実装**を通る。
//    🔴 T-07-09: 案件の公開（`PROJECT_PUBLISH`）も同じ 1 実装を通る（#28 とジョブが同じ値を作る）。
export {
  computeProjectPublishContentHash,
  computeProposalContentHash,
  gateContentHash,
  readProjectPublishGateHashInput,
  readProjectRequirementTexts,
  readProposalGateHashInput,
} from './gate-content-hash.js';
export type {
  ProjectPublishContentHashReader,
  ProposalContentHashReader,
} from './gate-content-hash.js';
// 🔴 T-07-09: 案件の公開のゲート待ち → 確定（docs/05 §11.11 / `F-014` / `F-020 AC-1`）。
//    🔴 `project_visibilities` の行を**作る**唯一の場所である（`apps/web` は解除しかしない）。
export {
  // 🔴 T-12-10: 未消費の `RECHECK` 要求の有無（`#26` の積み直しと `#27` の公開の状態）。
  hasPendingProjectRecheck,
  PROJECT_PUBLISH_SETTLE_OPERATION,
  PROJECT_VISIBILITY_AUDIT_ACTION,
  readProjectPublishRequest,
  settleProjectPublish,
  upsertProjectPublishRequest,
  withdrawProjectPublishRequest,
} from './project-publish.js';
export type {
  PendingProjectPublish,
  ProjectPublishRequestInput,
  ProjectPublishRequestWriter,
  ProjectPublishSettleInput,
  ProjectPublishSettlement,
} from './project-publish.js';
export type {
  CompletedReviewGate,
  PendingReviewGate,
  PendingReviewGateRow,
  ReviewGateHoldInput,
  ReviewGateKey,
  ReviewGateReader,
  ReviewGateResultInput,
  ReviewGateSaveOutcome,
} from './review-gate.js';
// 🔴 T-07-06: ゲートの対象を読み `GateInput` に組み立てる唯一の経路（docs/05 §11.2 の BUILD）。
//    🔴 「その公開範囲で出してはならない語」を決めるのはここだけである（ゲート本体に分岐が無い）。
export { GateFactsUnavailableError, loadGateInput, UnsupportedGateTargetError } from './gate-target.js';
export type { GateTargetLookup } from './gate-target.js';
// 🔴 T-05-05: ウイルススキャン結果の記録と適用（docs/05 §8.5 / §9.6 / `BR-26`）。
//    `CLEAN` へ戻す遷移が存在しない経路であり、呼び出し元は `apps/worker` のジョブだけである。
export { applyFileScanResult, listChatAttachmentKeysInUse, listStalledScanTargets } from './file-scan.js';
export type { FileScanResultInput, ScanApplyOutcome, StalledScanTarget } from './file-scan.js';
// 🔴 T-05-08: 隔離の周知先の引き当て（`docs/02` `F-011` 処理④）。所有側（分類 1 / 2）を
//    間違えると `sandbox` で取引先へ実メールが飛ぶため、呼び出し元をジョブ 1 ファイルに固定する。
export { readScanQuarantineNotice } from './scan-notice.js';
export type {
  ScanNoticeRecipient,
  ScanNoticeTarget,
  ScanQuarantineNotice,
} from './scan-notice.js';
// 🔴 経路 5（docs/05 §4.9）の読み取りの型。`TenantDb` / `HostTenantDb` と違い、
//    API 層が `toPartnerView()` の入力型として参照するため export する。
export type { PartnerScopeDb, PartnerScopeTarget } from './with-tenant.js';
export { createProjectCandidateAiRun, readProjectCandidateAiRun, failPendingProjectCandidateAiRun, claimProjectCandidateAiRun, finishProjectCandidateAiRun } from './project-candidate-ai.js';
// 🔴 T-06-05: `@db.Date` に渡す値の組み立て（docs/05 §6.4 #15 / #25 / #26）。
//    検索の述語（`search/**`）と `apps/web` の書き込み経路が**同じ変換**を通るための唯一の出所。
export { toDateOnly } from './date-only.js';
// 🔴 T-06-05: **検索の実装の唯一の置き場所**（docs/05 TBD-8 / `docs/03` §3.7 / SP-06 T-06-05）。
//    フリーワードの述語・検索条件の評価・決定的な `ORDER BY` はここにしか無い
//    （`tests/static/search-sql-single-path.test.ts` が全ソースを AST で走査して固定する）。
export {
  anonymousCandidateSearchPlan,
  assertStatusPriority,
  ENGINEER_LIST_ORDER_BY,
  ENGINEER_SKILL_MODE_DEFAULT,
  ENGINEER_SKILL_MODES,
  engineerPriceConditions,
  engineerSearchPlan,
  engineerSkillConditions,
  engineerSoftCriteria,
  freeWordAllOf,
  freeWordFilter,
  freeWordOr,
  freeWordTerms,
  isUnitPriceRangeInverted,
  ordersByFit,
  PROJECT_START_WINDOWS,
  resolveStartWindow,
  PROJECT_LIST_ORDER_BY,
  projectCursorPrefixWhere,
  PROJECT_STATUS_LIST_PRIORITY,
  projectSearchWhere,
} from './search/index.js';
export type {
  // ✅ 2026-10-16: 開始時期の区分（宣言は `search/start-window.ts`）。
  ProjectStartWindow,
  StartWindowRange,
  AnonymousCandidateSearchDeps,
  AnonymousCandidateSearchPlan,
  EngineerSearchCriteria,
  EngineerSearchPlan,
  EngineerSkillMode,
  EngineerWhereFragment,
  FreeWordFilter,
  ProjectSearchCriteria,
  ProjectWhereFragment,
  SearchPlan,
  SoftCondition,
} from './search/index.js';
// 🔴 T-10-03: 上限到達の判定材料と `usage_limit_states`（docs/02 F-027 / docs/05 §5.8 / migration 20260920000000）。
//    金額（USD）はこのモジュールの中に閉じる（`readAiDailyCost` / `probeAiCostHeadroom` は `apps/**` から呼ばない）。
//    書き手はジョブ（`syncUsageLimitStates` は `SystemTenantCtx`）だけ、主平面は読むだけ（#69 / #70）。
export {
  listUsageLimitStates,
  probeAiDailyCostLevel,
  readAiStopNotice,
  readTenantUsageSnapshot,
  syncUsageLimitStates,
  USAGE_LIMIT_AUDIT_ACTIONS,
  usageLimitPeriodKind,
} from './usage-limits.js';
export type {
  AiDailyCostLevelProbe,
  AiStopNotice,
  TenantUsageSnapshot,
  UsageLimitNotice,
  UsageLimitStateRow,
  UsageLimitSyncInput,
  UsageLimitSyncOutcome,
} from './usage-limits.js';
// 🔴 T-10-03: テナント管理者（分類 1）宛の運用メールの宛先。上限接近・到達の通知（`F-027` 処理④）が使う。
export { readTenantAdminRecipients } from './tenant-admin-recipients.js';
export type { TenantAdminRecipient } from './tenant-admin-recipients.js';
// 🔴 T-11-02 → T-12-12: テナント個別のクォータ上書き（`tenant_quota_overrides`。docs/02 F-057 / docs/05 §5.8.1 ⑧ / §6.9 API-A6 /
//    migration 20260924000000 / 20260928000000）の**読み取り**。書き手は `@ses/db/platform`（`app_platform_write` の INSERT）だけ。
//    判定（`usage.limit-check`）・表示（`GET /api/usage`）・執行（`email-send.ts` / `send-proposal.ts` / `send-hold-release.ts`）の
//    3 者が `resolveTenantQuotas`（6 計測。`HostTenantCtx` 限定 = `F-027 AC-1`）で**同じ上限値**を得る。パートナー文脈でも呼べるのは
//    `resolveTenantStorageQuota`（`STORAGE_BYTES` 1 計測。`issueSkillSheetUploadUrl` の執行点）だけ。
export { listPendingQuotaLoweringNotices, resolveTenantQuotas, resolveTenantStorageQuota } from './quota-overrides.js';
export type {
  PendingQuotaLoweringNotice,
  QuotaSource,
  ResolvedTenantQuotas,
  ResolvedTenantStorageQuota,
  TenantQuotaDefaults,
} from './quota-overrides.js';
// 🔴 T-11-11: `S-015` の検索述語（自社台帳〔RLS C3〕に対する 氏名 / 稼働可能時期 の絞り込み。docs/05 §6.4「#29 の改訂」）。
//    `#15` の 2 関数の組み合わせであり、フリーワードの照合は `search/free-word.ts` の 1 箇所のまま。
export { engineerShareSearchWhere } from './search/index.js';
export type { EngineerShareSearchCriteria } from './search/index.js';
// 🔴 T-10-12: 削除予告（`tenant.closing-notify`。docs/05 §9.7 / `F-064 AC-10`）の材料と、🔴 **配送済み判定の 1 関数**
//    （`readClosingNoticeDelivery`。T-10-09 の `tenant.purge-scan` / `tenant.purge` が両方これを呼ぶ）。
//    `MOCKED` を配送済みとみなすかは引数の `appEnv`（起動時解決）から `packages/config` の `isAllMockEmailEnv` で決める。
export {
  readClosingNoticeDelivery,
  readClosingNoticePhaseStatuses,
  readTenantClosingSchedule,
} from './tenant-closing-notice.js';
export type { ClosingNoticeDeliveryInput, TenantClosingSchedule } from './tenant-closing-notice.js';
// 🔴 T-10-12: ファンアウトの母集団（migration 20260926000000）。`LIVE`（既定）/ `CLOSING`。宣言側（`apps/worker/src/jobs/index.ts`）
//    が型として参照する。`listSchedulerFanoutTenants` 自体の呼び出し元は `runtime.ts` 1 箇所のまま。
export { SCHEDULER_FANOUT_POPULATIONS } from './scheduler-fanout.js';
export type { SchedulerFanoutPopulation } from './scheduler-fanout.js';
// 🔴 T-10-09: 削除の実行（`tenant.purge`。docs/05 §9.7 / `F-064 AC-1`〜`AC-4`）。**何を消すか**は `@ses/config` の `PURGE_SPEC`、
//    **どこまで届くか**は削除スコープ（`app.purge_scope`。`withPurgeScope` は export しない）。順序（S3 → DB → 状態遷移）と
//    配送確認（`readClosingNoticeDelivery`）はワーカーの責務。書き手はジョブ（`SystemTenantCtx`）だけ、主平面は `countVisiblePurgeTargets`
//    （通常の RLS で見える範囲の件数）を読むだけ。
export {
  applyPurgeSpec,
  buildPurgeStatements,
  completeTenantPurge,
  countPurgePending,
  countVisiblePurgeTargets,
  finishTenantPurgeRun,
  hasCompletedTenantPurge,
  listPurgeObjectKeys,
  startTenantPurgeRun,
  TENANT_PURGE_AUDIT_ACTION,
  TENANT_PURGE_CAUSE,
  tenantPurgeFailureReason,
} from './tenant-purge.js';
export type {
  PurgeObjectTarget,
  PurgeStatements,
  TenantPurgeCounts,
  TenantPurgeFailureStage,
  TenantPurgeRunFinish,
  TenantPurgeRunStart,
  TenantPurgeTransition,
} from './tenant-purge.js';
// 🔴 T-10-09: 返却（#77 / #78 / `export.generate`。`F-064 AC-5`〜`AC-8`）。読み出しは `withTenant` と同じ RLS（二重境界）。
//    `resolveDataExportDownload` は `issueDownloadUrl` の `loadSubject` から呼ぶ（署名は `apps/web/lib/storage/download.ts` の 1 経路）。
export {
  claimDataExportRun,
  CLOSING_RETURN_EXPORT_KIND,
  CLOSING_RETURN_SCOPE,
  createDataExportRequest,
  DATA_EXPORT_AUDIT_ACTIONS,
  dataExportDownloadSummary,
  DataExportNotAllowedError,
  listDataExportRequests,
  readClosingReturnDataset,
  readTenantRetentionState,
  resolveDataExportDownload,
  settleDataExport,
} from './data-export.js';
export type {
  ClosingReturnScope,
  CreateDataExportInput,
  DataExportClaim,
  DataExportDownloadTarget,
  DataExportRequestView,
  DataExportSettlement,
  TenantRetentionState,
} from './data-export.js';
// 🔴 T-12-18 ⑪: `S-041` の CSV エクスポート（#10b）の監査記録 `audit_log.export`（docs/05 §6.3 #10b / §16.1）。
//    `summary` の組み立てをここに閉じ、CSV を生成する側（`apps/web/lib/audit-logs/**` / route）に `summary` の識別子を置かない。
export { AUDIT_LOG_EXPORT_AUDIT_ACTION, recordAuditLogExport } from './audit-log-export.js';
export type { AuditLogExportMeta, AuditLogExportOutcome } from './audit-log-export.js';
// ✅ 2026-10-19（#128）: DM の既読表示。相手の既読位置を SECURITY DEFINER 関数 `app_dm_peer_read` で 1 値だけ読む
//    （`chat_read_states` の C7 SELF は変えない）。
export { readDmPeerReadMessageIds } from './chat-dm-peer-read.js';
export { isChatAnnouncementOutsideMyWindow } from './chat-announcement-window.js';

export { createIntakeAiRun, readIntakeAiRun, failPendingIntakeAiRun, claimIntakeAiRun, finishIntakeAiRun } from './intake-ai.js';
// ✅ 2026-12-02: 人材の経歴サマリの AI 下書き（`proposal-drafter`。docs/05 §7.14）。
export {
  CAREER_SUMMARY_AI_ROLE,
  CAREER_SUMMARY_AUDIT_ACTION,
  CAREER_SUMMARY_AUDIT_OPERATIONS,
  CAREER_SUMMARY_DRAFT_VIEW_SELECT,
  careerSummaryInputHash,
  decideCareerSummaryDraft,
  readCareerSummaryApprovalMode,
  readCareerSummaryCommerceNames,
  linkIntakeCareerSummaryIn,
  readCareerSummaryInputIn,
  readCareerSummaryJobState,
  readCareerSummarySaveStateIn,
  requestCareerSummaryDraft,
  toCareerSummaryDraftView,
  writeCareerSummaryJobResult,
  type CareerSummaryDraftDecision,
  type CareerSummaryDraftView,
  type CareerSummaryJobState,
  type CareerSummaryJobWrite,
  type CareerSummaryMaskValues,
  type CareerSummaryProvenance,
  type CareerSummarySaveStateDb,
  type CareerSummaryWriteResult,
} from './engineer-career-summary.js';
