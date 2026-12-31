import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { archiveGame, restoreGame } from "@/server/game-lifecycle";
import { gameErrorResponse } from "../../game-error-response";

type RouteContext = {
  params: Promise<{ gameId: string }>;
};

async function handle(context: RouteContext, action: (hostId: string, gameId: string) => Promise<void>) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const { gameId } = await context.params;
    await action(session.user.id, gameId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return gameErrorResponse(error);
  }
}

export const POST = (_request: Request, context: RouteContext) => handle(context, archiveGame);

/** Takes the game out of the archive. */
export const DELETE = (_request: Request, context: RouteContext) => handle(context, restoreGame);
