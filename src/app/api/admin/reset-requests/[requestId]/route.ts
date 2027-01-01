import { runAdminAction } from "@/server/admin/access";
import {
  decideResetRequest,
  resetDecisionSchema,
} from "@/server/admin/reset-requests";

type RouteContext = { params: Promise<{ requestId: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  return runAdminAction(async () =>
    decideResetRequest(
      (await params).requestId,
      resetDecisionSchema.parse(await request.json()),
    ),
  );
}
