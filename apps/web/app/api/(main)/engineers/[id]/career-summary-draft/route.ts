import { requireExecutable, requireNotViewer, requireRole } from '../../../../../../lib/api/guards';
import { withApiRoute } from '../../../../../../lib/api/withApiRoute';
import { readRequestMeta } from '../../../../../../lib/auth/session';
import { runCareerSummaryDraftCommand } from '../../../../../../lib/engineers/career-summary';
import { careerSummaryDraftBodySchema, engineerParamsSchema } from '../../../../../../lib/engineers/schemas';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * ✅ 2026-12-02: `POST /api/engineers/{id}/career-summary-draft`（`S-007`。docs/05 §6.4 #16c）。
 * 経歴サマリの AI 下書き（`proposal-drafter`）の採用・破棄・再作成の依頼。
 * 🔴 ホストの書き手だけ（自社所属の人材だけが対象。取引先の人材は 404）。監査ログはサービスが同じトランザクションで書く
 *    （操作と列名だけ。本文を載せない）。
 */
export const POST = withApiRoute(
  {
    label: 'POST /api/engineers/{id}/career-summary-draft',
    guards: [requireRole(['OWNER', 'ADMIN', 'SALES']), requireExecutable(), requireNotViewer()],
    params: engineerParamsSchema,
    body: careerSummaryDraftBodySchema,
  },
  async ({ ctx, params, body }) => {
    const meta = await readRequestMeta();
    return Response.json(
      await runCareerSummaryDraftCommand(ctx, params.id, body, { ipAddress: meta.ipAddress, now: new Date() }),
    );
  },
);
