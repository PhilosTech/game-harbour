import { runAdminAction } from "@/server/admin/access";
import { deletePublicGame } from "@/server/admin/public-games";

type RouteContext = { params: Promise<{ gameId: string }> };

export async function DELETE(_request: Request, { params }: RouteContext) {
  return runAdminAction(async () => deletePublicGame((await params).gameId));
}
