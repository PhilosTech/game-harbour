import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { updateGameSetup } from "@/server/games";
import { gameErrorResponse } from "../../game-error-response";

type RouteContext = {
  params: Promise<{ gameId: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { gameId } = await context.params;
    const body = await request.json();
    const game = await updateGameSetup(session.user.id, gameId, body);
    return NextResponse.json(game);
  } catch (error) {
    return gameErrorResponse(error);
  }
}
