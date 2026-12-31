import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { saveGeneratedGame } from "@/server/games";
import { gameErrorResponse } from "../../../game-error-response";

type RouteContext = {
  params: Promise<{ gameId: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { gameId } = await context.params;
    const body = await request.json();
    await saveGeneratedGame(session.user.id, gameId, body);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return gameErrorResponse(error);
  }
}
