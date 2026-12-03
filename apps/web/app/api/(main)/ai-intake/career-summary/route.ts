// ✅ 2026-12-03（宮田の指示）: 人材の新規登録画面で、入力中の経歴から経歴サマリを AI（`proposal-drafter`）で作る。
//
// 🔴 LLM に渡すのは経歴の行（期間・役割・業務内容・技術）とスキル名・年数だけ（`buildCareerSummaryInput` の型に
//    それ以外の欄が無い）。さらに自由文に混じった氏名・イニシャル・連絡先・生年月日・所属・単価と、テナントの
//    エンド企業名・取引先名を、ここで `mask()` してから一時的な実行記録に置く（原文は保存しない。3 時間で失効）。
// 🔴 結果は画面に返すだけで、台帳には書かない（利用者が欄に入れて登録したときに初めて保存される）。
// 🔴 ホストの利用者だけ（取引先の利用者は他社名・エンド企業名で伏せられないため。既存の経歴サマリと同じ範囲）。
import { z } from 'zod';
import { createIntakeAiRun, failPendingIntakeAiRun, readCareerSummaryCommerceNames, readIntakeAiRun, requireHost } from '@ses/db';
import { requireExecutable, requireNotViewer, requireRole } from '../../../../../lib/api/guards';
import { withApiRoute } from '../../../../../lib/api/withApiRoute';
import { NotFoundError } from '../../../../../lib/api/errors';
import { requireIntakeCareerSummaryQueue } from '../../../../../lib/jobs/intake-career-summary-queue';
import {
  buildCareerSummaryRunInput,
  careerSummaryRequestSchema,
  careerSummaryRunInputSchema,
  careerSummaryRunOutputSchema,
} from '../../../../../lib/ai-intake/career-summary-run';

const editable = ['OWNER', 'ADMIN', 'SALES'] as const;
/** 実行記録の寿命。登録時に「この記録の文を採用した」と照合するため、入力にかかる時間を見込む。 */
const RUN_TTL_MS = 3 * 60 * 60 * 1000;

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = withApiRoute({
  label: 'POST /api/ai-intake/career-summary', guards: [requireRole([...editable]), requireExecutable(), requireNotViewer()], body: careerSummaryRequestSchema,
}, async ({ ctx, body }) => {
  requireHost(ctx);
  const payload = buildCareerSummaryRunInput(body, await readCareerSummaryCommerceNames(ctx));
  if (payload === null) return Response.json({ status: 'NO_INPUT' });
  const run = await createIntakeAiRun(ctx, { kind: 'ENGINEER', payload, expiresAt: new Date(Date.now() + RUN_TTL_MS) });
  try { await requireIntakeCareerSummaryQueue().enqueue({ tenantId: ctx.tenantId, runId: run.id }); }
  catch (error) { await failPendingIntakeAiRun(ctx, run.id); throw error; }
  return Response.json({ status: 'PENDING', runId: run.id }, { status: 202 });
});

export const GET = withApiRoute({
  label: 'GET /api/ai-intake/career-summary', guards: [requireRole([...editable]), requireExecutable(), requireNotViewer()], query: z.object({ runId: z.uuid() }).strict(),
}, async ({ ctx, query }) => {
  requireHost(ctx);
  const run = await readIntakeAiRun(ctx, { id: query.runId, now: new Date() });
  // 🔴 技術名の整理（`/api/ai-intake`）の実行記録は読ませない（入力の形で見分ける）。
  if (!run || !careerSummaryRunInputSchema.safeParse(run.input).success) throw new NotFoundError();
  if (run.status === 'FAILED') return Response.json({ status: 'FAILED' });
  if (run.status !== 'COMPLETED') return Response.json({ status: 'PENDING' });
  const output = careerSummaryRunOutputSchema.parse(run.output);
  return Response.json('summary' in output ? { status: 'COMPLETED', summary: output.summary } : { status: 'SKIPPED', reason: output.skipped });
});
