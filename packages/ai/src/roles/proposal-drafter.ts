// packages/ai/src/roles/proposal-drafter.ts
// ✅ 2026-12-02（宮田の指示）: `proposal-drafter`（CLAUDE.md §12.2「エンジニア紹介文のドラフト」）のうち、
//    人材の**経歴サマリ**の下書き。送信はしない（下書きを返すだけ）。
//
// 🔴 入力は `MaskedText` だけ（`mask()` を経た経歴の行とスキル名・年数の JSON）。氏名・単価などの
//    フィールドは呼び出し側の入力型（`@ses/domain` の `CareerSummaryInput`）に存在しない。
// 🔴 docs/05 §7.1 の表にある提案メールの下書き（`{ subject, body, engineerIntro, unusedNotes }`）は
//    未実装である。同じロールで提案メールを実装するときは、出力スキーマを別の spec に分けること
//    （プロンプト版を上げるたびに出力スキーマを変えない。docs/05 §7.7）。
import { z } from 'zod';
import { ROLE_PURPOSE } from '@ses/domain';
import type { MaskedText } from '../mask.js';
import { currentProposalDrafterPrompt, PROMPT_KIT } from '../prompts.js';
import { defineRoleSpec } from './define.js';

export type CareerSummaryDrafterInput = { readonly facts: MaskedText };
const inputSchema: z.ZodType<CareerSummaryDrafterInput> = z.object({
  facts: z.custom<MaskedText>((value) => typeof value === 'string' && value.length > 0),
});

/** 出力の行数（3〜6 行）と 1 行の長さ。🔴 JSON Schema 側は min/max を無視するので受信後の `safeParse` が担保する。 */
export const CAREER_SUMMARY_MIN_LINES = 3;
export const CAREER_SUMMARY_MAX_LINES = 6;
export const CAREER_SUMMARY_LINE_MAX = 200;

export const careerSummaryDrafterOutputSchema = z.object({
  lines: z.array(z.string().trim().min(1).max(CAREER_SUMMARY_LINE_MAX)).min(1).max(CAREER_SUMMARY_MAX_LINES),
}).refine((value) => value.lines.length >= CAREER_SUMMARY_MIN_LINES, { message: '行数が足りません' });
export type CareerSummaryDrafterOutput = z.infer<typeof careerSummaryDrafterOutputSchema>;

/** 出力の行を保存する本文にする（行頭の「・」を揃える）。 */
export function careerSummaryTextFromOutput(output: CareerSummaryDrafterOutput): string {
  return output.lines
    .map((line) => line.trim().replace(/^[・\-*•]\s*/u, ''))
    .filter((line) => line.length > 0)
    .map((line) => `・${line}`)
    .join('\n');
}

const prompt = currentProposalDrafterPrompt();
export const careerSummaryDrafterSpec = defineRoleSpec<CareerSummaryDrafterInput, CareerSummaryDrafterOutput>({
  role: 'proposal-drafter',
  purpose: ROLE_PURPOSE['proposal-drafter'],
  inputSchema,
  outputSchema: careerSummaryDrafterOutputSchema,
  promptVersion: prompt.version,
  buildPrompt: (input) => prompt.build(PROMPT_KIT, input),
  // 🔴 モデル ID を書かない（段だけ。実 ID は起動時の設定とテナント別の上書きが決める）。
  defaultModel: 'DEFAULT',
  maxOutputTokens: 1024,
  timeoutMs: 30000,
});
