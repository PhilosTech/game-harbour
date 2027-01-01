import { runAdminAction } from "@/server/admin/access";
import { createResetLink } from "@/server/admin/reset-requests";

type RouteContext = { params: Promise<{ hostId: string }> };

export async function POST(_request: Request, { params }: RouteContext) {
  return runAdminAction(async () => createResetLink((await params).hostId));
}
