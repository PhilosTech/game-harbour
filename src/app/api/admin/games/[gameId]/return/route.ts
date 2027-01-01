import { runAdminAction } from "@/server/admin/access";
import { returnGameToAuthor } from "@/server/admin/public-games";

type RouteContext = { params: Promise<{ gameId: string }> };

export async function POST(_request: Request, { params }: RouteContext) {
  return runAdminAction(async () => returnGameToAuthor((await params).gameId));
}
