import { requireExecutable, requireNotViewer, requireRole } from '../../../../../../lib/api/guards';
import { withApiRoute } from '../../../../../../lib/api/withApiRoute';
import { readRequestMeta } from '../../../../../../lib/auth/session';
import {
  changeEngineerPublication, engineerPublicationBodySchema, ENGINEER_PUBLICATION_ROLES,
} from '../../../../../../lib/engineers/publication';
import { engineerParamsSchema } from '../../../../../../lib/engineers/schemas';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const PUT = withApiRoute(
  {
    label: 'PUT /api/engineers/{id}/publication',
    guards: [requireRole([...ENGINEER_PUBLICATION_ROLES]), requireExecutable(), requireNotViewer()],
    params: engineerParamsSchema,
    body: engineerPublicationBodySchema,
  },
  async ({ ctx, params, body }) => {
    const { ipAddress } = await readRequestMeta();
    return Response.json(await changeEngineerPublication(ctx, params.id, body, new Date(), ipAddress));
  },
);
