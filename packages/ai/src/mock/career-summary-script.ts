// packages/ai/src/mock/career-summary-script.ts
// ✅ 2026-12-02: `proposal-drafter`（経歴サマリの下書き）のモック応答。**データだけ**を出す。
//
// 🔴 どの環境でこれを使うかは起動時の配線（`apps/worker/src/runtime.ts`）1 箇所が決める。
//    `packages/ai` は `APP_ENV` を知らない。AI が実接続（`ai: 'real'`）の環境では使われない。
// 🔴 `development` の既定応答を置かない決定（Issue #44）は `gate-inspector` のためのものであり、ここは
//    経歴サマリのジョブ専用のモック（別インスタンス）に渡す台本である。ゲートの挙動は変えない。
// 🔴 入力に依らず同じ文を返す（決定的）。開発・デモの画面で「モックの文だ」と分かる語を含める。
import type { MockAnthropicStep } from './anthropic.js';

export const MOCK_CAREER_SUMMARY_LINES = [
  '業務システムの開発に従事し、設計から実装・テストまでを担当',
  '登録された経歴とスキルをもとにした下書きの例（開発・デモ環境のモック応答）',
  '内容は実際の経歴に合わせて確認・修正が必要',
] as const;

export const MOCK_CAREER_SUMMARY_STEP: MockAnthropicStep = {
  kind: 'output',
  output: { lines: [...MOCK_CAREER_SUMMARY_LINES] },
};

/** 経歴サマリのジョブ専用モックの台本（1 手。尽きたら最後の 1 つを繰り返す）。 */
export const MOCK_CAREER_SUMMARY_SCRIPT: readonly MockAnthropicStep[] = [MOCK_CAREER_SUMMARY_STEP];
