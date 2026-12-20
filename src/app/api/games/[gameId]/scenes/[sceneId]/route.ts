import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { deleteGameScene, GameError, updateGameScene } from "@/server/games";
import { gameErrorResponse } from "../../../game-error-response";

type RouteContext = {
  params: Promise<{ gameId: string; sceneId: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { gameId, sceneId } = await context.params;
    const body = await request.json();
    const result = await updateGameScene(session.user.id, gameId, sceneId, body);
    return NextResponse.json(result);
  } catch (error) {
    return gameErrorResponse(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { gameId, sceneId } = await context.params;
    await deleteGameScene(session.user.id, gameId, sceneId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof GameError) {
      const status =
        error.code === "NOT_FOUND"
          ? 404
          : error.code === "NOT_EDITABLE"
            ? 403
            : 400;
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status },
      );
    }
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
