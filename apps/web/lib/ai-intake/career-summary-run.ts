// ✅ 2026-12-03: 登録前の経歴サマリの実行記録（`intake_ai_runs`）の入力と出力の形と、入力の組み立て。
//
// 🔴 `buildCareerSummaryRunInput` が「AI に届くもの」を決める唯一の場所（web の主たる伏せ処理）。
//    経歴の行とスキル名・年数だけを `buildCareerSummaryInput` で組み、氏名・イニシャル・連絡先・生年月日・所属・単価と、
//    テナントの案件のエンド企業名・取引先名を `mask()` で伏せる。原文と既知値は返さない（保存させない）。
import { z } from 'zod';
import { mask } from '@ses/ai';
import { careerSummaryInputHash } from '@ses/db';
import { buildCareerSummaryInput, careerSummaryFactsJson, CAREER_SUMMARY_TEXT_MAX, isCareerSummaryInputEmpty } from '@ses/domain';

const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const text = (max: number) => z.string().max(max);
const known = (max: number) => z.array(z.string().trim().max(200)).max(max);

/** `POST /api/ai-intake/career-summary` の body。 */
export const careerSummaryRequestSchema = z.object({
  careers: z.array(z.object({
    periodFrom: month, periodTo: month.nullable(), role: text(200), description: text(4000), technologies: text(1000),
  }).strict()).max(50),
  /** `free = true` は辞書外のスキル（要約の材料にはするが、台帳の入力のハッシュには含めない）。 */
  skills: z.array(z.object({ name: z.string().trim().max(80), years: z.number().min(0).max(99), free: z.boolean() }).strict()).max(100),
  /** 伏せる値（入力中の氏名・イニシャル・連絡先・生年月日・所属・単価）。🔴 保存しない。 */
  known: z.object({
    fullNames: known(4), birthDates: known(1), emails: known(2), phones: known(2), affiliations: known(2), unitPrices: known(2),
  }).strict(),
}).strict();
export type CareerSummaryRequest = z.infer<typeof careerSummaryRequestSchema>;

/** 実行記録の入力 = 伏せた後の事実の JSON・伏せた箇所の数・台帳と同じ規則の入力のハッシュ（登録時の照合用）。 */
export const careerSummaryRunInputSchema = z.object({
  careerSummaryFacts: z.string().min(1).max(60_000),
  maskHits: z.number().int().min(0),
  inputHash: z.string().regex(/^[0-9a-f]{64}$/),
}).strict();
export type CareerSummaryRunInput = z.infer<typeof careerSummaryRunInputSchema>;

/** 出力 = 作った文と出所（§12.3）、または呼ばなかった理由（今月の件数の枠・日次の原価上限）。 */
export const careerSummaryRunOutputSchema = z.union([
  z.object({
    summary: z.string().min(1).max(CAREER_SUMMARY_TEXT_MAX),
    role: z.literal('proposal-drafter'),
    promptVersion: z.string().min(1),
    modelId: z.string().min(1),
    generatedAt: z.iso.datetime(),
  }).strict(),
  z.object({ skipped: z.enum(['QUOTA', 'COST_LIMIT']) }).strict(),
]);

const nonEmpty = (values: readonly string[]): string[] => [...new Set(values.filter((value) => value.length > 0))];

/** 材料が無ければ `null`（AI を呼ばない）。 */
export function buildCareerSummaryRunInput(body: CareerSummaryRequest, commerceNames: readonly string[]): CareerSummaryRunInput | null {
  const toSource = (skills: CareerSummaryRequest['skills']) => skills.map((skill) => ({ name: skill.name, yearsOfExperience: skill.years }));
  const input = buildCareerSummaryInput({ careers: body.careers, skills: toSource(body.skills) });
  if (isCareerSummaryInputEmpty(input)) return null;
  const masked = mask(careerSummaryFactsJson(input), {
    fullNames: nonEmpty(body.known.fullNames),
    birthDates: nonEmpty(body.known.birthDates),
    emails: nonEmpty(body.known.emails),
    phones: nonEmpty(body.known.phones),
    affiliations: nonEmpty(body.known.affiliations),
    unitPrices: nonEmpty(body.known.unitPrices),
    endClientNames: nonEmpty([...commerceNames]),
  });
  // 台帳の入力（`readCareerSummaryInputIn`）は辞書のスキルだけを読むので、ハッシュも辞書のスキルだけで作る。
  const ledgerInput = buildCareerSummaryInput({ careers: body.careers, skills: toSource(body.skills.filter((skill) => !skill.free)) });
  return { careerSummaryFacts: masked.text, maskHits: masked.hits.length, inputHash: careerSummaryInputHash(ledgerInput) };
}
