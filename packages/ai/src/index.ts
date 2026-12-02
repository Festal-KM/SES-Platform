// packages/ai/src/index.ts — `@ses/ai` の公開 API。
//
// 🔴 公開する**実行系は `runRole` の 1 本だけ**である（docs/05 §7.2 / CLAUDE.md §3.2）。
//    ここから汎用の生成関数（`generateText` 等）を出さない。
// 🔴 `MockAnthropicClient` のクラスは re-export しない（`packages/connectors` と同じ規律。
//    docs/05 §13.1）。到達経路は `createAiClient(kind, ...)` の 1 本であり、業務コードが
//    「この環境ならモック」というリクエストごとの分岐を書けないようにする。

import { AnthropicApiClient, type AnthropicClient, type AnthropicMessagesApi } from './client.js';
import { AiClientNotAvailableError, MockAnthropicScriptNotApplicableError } from './errors.js';
import { MockAnthropicClient, type MockAnthropicClientOptions } from './mock/index.js';

// 🔴 **クライアントのポート（`AnthropicClient` / `AiClientRequest` / `AnthropicApiClient`）を
//    バレルから出さない。** 出すと `createAiClient(...)` の戻り値を業務コードが直接呼べる形が
//    「公開 API」になり、`runRole` を経ない = `AiUsage` に残らない呼び出しが書けてしまう
//    （docs/05 §7.3 / `F-026 AC-1`）。実際の呼び出し元は
//    `tests/static/ai-single-path.test.ts` が `packages/ai/src/run.ts` 1 本に固定する。
//    ここから出すのは「SDK アダプタを起動時に配線するために要る型」だけである。
export {
  createAnthropicMessagesApi,
  ZERO_TOKEN_USAGE,
  type AiOutputSchema,
  type AiTokenUsage,
  type AnthropicMessagesApi,
  type AnthropicMessagesRequest,
  type AnthropicMessagesResult,
  type AnthropicSdkOptions,
} from './client.js';
export {
  AiClientError,
  AiClientNotAvailableError,
  AiCostLimitExceededError,
  AiUsageNotRecordedError,
  MockAnthropicScriptNotApplicableError,
  type AiClientErrorKind,
} from './errors.js';
// 🔴 マスキング（`BR-11` / `BR-12`）。`MaskedText` を作れるのは `mask`（実行時のデータ）と
//    `maskedTemplate`（ソース上のリテラル）だけであり、ここでもそれ以外を出さない
//    （`as MaskedText` が `packages/ai/src/mask.ts` 以外に現れないことは
//    `tests/static/masked-text-single-path.test.ts` が検査する）。
export {
  mask,
  maskedTemplate,
  MASK_CATEGORIES,
  // 🔴 伏せ字の語彙（種別 → 表示）。ゲートの画面・プロンプトが同じ表を見るための出所であり、
  //    個人情報を含まない（T-07-05）。
  MASK_PLACEHOLDERS,
  type ContentBlock,
  type KnownCommerceValues,
  type KnownPiiValues,
  type KnownSensitiveValues,
  type MaskCategory,
  type MaskedText,
  type MaskHit,
  type MaskMethod,
  type MaskResult,
} from './mask.js';
// 🔴 T-07-06: 品質ゲートのパイプラインが使う写像（docs/05 §11.2 / §11.4 / §11.7）。
//    `prepareGateExamination` は **`mask()` を必ず通す**唯一の入口であり、
//    ここを迂回して `runRole(gateInspectorSpec, ...)` に生の本文を渡すことは型としてできない
//    （`GateInspectorSection.text` は `MaskedText`）。
export {
  EmptyGateContentError,
  interpretGateInspection,
  prepareGateExamination,
  toRawOffset,
  type InterpretedGateInspection,
  type MaskOffsetMap,
  type PreparedGateExamination,
} from './gate/examine.js';
// 🔴 T-07-10: `gate.hold-release` が上限の余地を判定するための下限見積り（docs/05 §9.3）。
//    **金額を持たない**（トークン数だけ）。金額へ写すのは `packages/db` である（§17.2 #24-②）。
export { gateInspectorReservationFloor, type AiReservationFloor } from './gate/reservation.js';
export { catalogRoleModelResolver, type ModelCatalog, type RoleModelQuery, type RoleModelResolver } from './models.js';
// 🔴 プロンプト管理（docs/05 §7.7 / T-07-05）。**文面ではなく「版で引く手段」だけを出す。**
//    `PROMPT_KIT`（プロンプトの組み立て道具）は出さない —— 出すと、ロール定義を経ない
//    プロンプトを外で自作できるようになる（docs/05 §7.2）。
export {
  currentGateInspectorPrompt,
  gateInspectorPromptAtVersion,
  MASK_PLACEHOLDER_LIST,
  PromptRegistryError,
  registeredPromptRoles,
  UnknownPromptVersionError,
} from './prompts.js';
// 🔴 ロール定義の登録口（docs/05 §7.4 の「登録時の静的チェック」）と `gate-inspector`。
export {
  assertOutputSchemaSupported,
  defineRoleSpec,
  InvalidRoleSpecError,
  parsePromptVersion,
  PROMPT_VERSION_PATTERN,
  UnsupportedOutputSchemaError,
  type ParsedPromptVersion,
} from './roles/define.js';
export {
  GATE_INSPECTOR_COMMERCE_KINDS,
  GATE_INSPECTOR_CONSISTENCY_KINDS,
  GATE_INSPECTOR_MAX_FINDINGS,
  GATE_INSPECTOR_MAX_OUTPUT_TOKENS,
  GATE_INSPECTOR_MAX_SECTIONS,
  GATE_INSPECTOR_MAX_WARNINGS,
  GATE_INSPECTOR_PII_KINDS,
  GATE_INSPECTOR_TIMEOUT_MS,
  gateInspectorOutputSchema,
  gateInspectorSpec,
  gateInspectorSpecAtVersion,
  type GateInspectorCommerceFinding,
  type GateInspectorFinding,
  type GateInspectorInput,
  type GateInspectorOutput,
  type GateInspectorPiiFinding,
  type GateInspectorSection,
  type GateInspectorWarning,
} from './roles/gate-inspector.js';
export { decideRetry, MAX_LLM_ATTEMPTS, RETRY_BACKOFF_MS, RETRY_JITTER_RATIO, type RetryDecision, type RetryInput } from './retry.js';
export * from './roles/types.js';
export { createRoleRunner, estimateInputTokens, type AiRoleRunner, type AiRuntime } from './run.js';
export { matchExplainerSpec, matchExplainerOutputSchema, type MatchExplainerInput, type MatchExplainerOutput } from './roles/match-explainer.js';
export { skillNormalizerSpec, skillNormalizerOutputSchema, type SkillNormalizerInput, type SkillNormalizerOutput } from './roles/skill-normalizer.js';
// ✅ 2026-12-02: `proposal-drafter`（v1 = 人材の経歴サマリの下書き）。
export {
  CAREER_SUMMARY_LINE_MAX,
  CAREER_SUMMARY_MAX_LINES,
  CAREER_SUMMARY_MIN_LINES,
  careerSummaryDrafterOutputSchema,
  careerSummaryDrafterSpec,
  careerSummaryTextFromOutput,
  type CareerSummaryDrafterInput,
  type CareerSummaryDrafterOutput,
} from './roles/proposal-drafter.js';
// 🔴 プロンプトインジェクションの境界（docs/05 §7.8）。ロールのプロンプトは外部由来の本文を
//    `wrapUntrusted` で囲み、システム側に `UNTRUSTED_BOUNDARY_INSTRUCTION` を必ず含める。
export {
  UNTRUSTED_BOUNDARY_INSTRUCTION,
  UNTRUSTED_CLOSE_TAG,
  UNTRUSTED_DOCUMENT_TAG_NAME,
  UNTRUSTED_OPEN_TAG,
  wrapUntrusted,
} from './untrusted.js';
export {
  type AiAttemptUsage,
  type AiCostGuard,
  type AiCostReservation,
  type AiUnitCountInput,
  type AiUsageRecordInput,
  type AiUsageRecorder,
} from './usage.js';
// モックの**設定の型**だけは出す（起動時の配線が応答を与えるため）。クラスそのものは出さない。
export type { MockAnthropicClientOptions, MockAnthropicStep } from './mock/index.js';
// 🔴 T-07-11: `demo` の既定応答（Issue #44 の回答 ①。docs/05 §13.2）。**データだけ**を出す。
//    どの環境でこれを使うかを決めるのは起動時の配線であり、`packages/ai` は `APP_ENV` を知らない。
export { DEMO_GATE_INSPECTOR_PASS_STEP, DEMO_MOCK_ANTHROPIC_SCRIPT } from './mock/index.js';
// ✅ 2026-12-02: 経歴サマリのジョブ専用モックの台本（データだけ。使う環境は worker の起動配線が決める）。
export { MOCK_CAREER_SUMMARY_LINES, MOCK_CAREER_SUMMARY_SCRIPT, MOCK_CAREER_SUMMARY_STEP } from './mock/index.js';

/**
 * 起動時 DI（docs/05 §13.1）が選ぶ実装種別。
 *
 * 🔴 `packages/config` の `ConnectorImplementationKind` と**同じ値集合**でなければならない。
 *    `packages/ai` は `@ses/config` に依存しない（設定の解釈は 1 箇所に閉じ、ここは結果を
 *    受け取るだけ）ため構造的に一致させ、`tests/static/connector-selection-mirror.test.ts` が
 *    両者のリテラル集合を突合する（`packages/connectors/src/types.ts` と同じ整理）。
 */
export const AI_IMPLEMENTATION_KINDS = ['real', 'mock', 'sandboxRecipientScoped'] as const;

export type AiImplementationKind = (typeof AI_IMPLEMENTATION_KINDS)[number];

export type AiClientRuntimeOptions = {
  /**
   * `real` のときに必須。`createAnthropicMessagesApi()`（SDK アダプタ）の戻り値を渡す。
   * 🔴 未指定でモックへ倒さない（CLAUDE.md §11.1）。
   */
  readonly messagesApi?: AnthropicMessagesApi;
  /** `mock` のときの応答スクリプト（docs/05 §17.5）。 */
  readonly mock?: MockAnthropicClientOptions;
};

/**
 * 🔴 AI クライアントを組み立てる唯一の入口。起動時に 1 回だけ呼ぶ
 *    （`createConnectors` と同じ位置づけ。リクエストごとに呼ばない）。
 *
 * 🔴 `APP_ENV` をここで見ない。分岐は `packages/config` の `resolveConnectorSelection` 1 箇所であり、
 *    本関数はその結果（`selection.ai`）を受け取るだけである。
 * 🔴 `production` でモックが選ばれない担保は 2 段（`envSchema` の枝 / `assertNoMockInProduction`）で
 *    既に効いている。本関数は**未登録の実装をモックで代替しない**ことだけを守る。
 */
export function createAiClient(
  kind: AiImplementationKind,
  options: AiClientRuntimeOptions = {},
): AnthropicClient {
  switch (kind) {
    case 'mock':
      return new MockAnthropicClient(options.mock ?? {});
    case 'real': {
      // 🔴 T-09-11: モックの台本は `real` に適用できない。黙って無視せず起動を止める（`createEmailSender` と同型）。
      if (options.mock !== undefined) throw new MockAnthropicScriptNotApplicableError(kind);
      if (options.messagesApi === undefined) {
        throw new AiClientNotAvailableError(
          'real',
          'createAnthropicMessagesApi() の戻り値（SDK アダプタ）が渡されていません。',
        );
      }
      return new AnthropicApiClient(options.messagesApi);
    }
    default:
      // 🔴 `sandboxRecipientScoped` は**メール専用**の実装種別である（宛先分類で実装が分岐する。
      //    docs/05 §8.2）。AI には宛先の概念が無く、`resolveConnectorSelection` も `ai` に
      //    この値を返さない。渡されたら設定の取り違えなので起動を止める。
      throw new AiClientNotAvailableError(kind, 'AI に宛先分類による差し替えは存在しません。');
  }
}
