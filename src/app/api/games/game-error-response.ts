import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { GameStateInvalidError } from "@/ecosystems/living-chronicles/server/game-state-service";
import { GenerationInvalidError } from "@/ecosystems/living-chronicles/server/generation-rows";
import { GameError } from "@/server/games";

/** Maps errors thrown by game services to the JSON shape the bridge editor reads. */
export function gameErrorResponse(error: unknown) {
  if (error instanceof GameStateInvalidError) {
    return NextResponse.json(
      { error: error.message, code: "STATE_INVALID", issues: error.issues },
      { status: 422 },
    );
  }
  if (error instanceof GenerationInvalidError) {
    return NextResponse.json(
      { error: error.message, code: "GENERATION_INVALID", problems: error.problems },
      { status: 422 },
    );
  }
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
  if (error instanceof z.ZodError) {
    const code = error.issues[0]?.message ?? "INVALID_PAYLOAD";
    return NextResponse.json({ error: "Invalid payload", code }, { status: 400 });
  }
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    // e.g. two rows swapped keys in one save
    return NextResponse.json(
      { error: "Key conflict", code: "KEY_CONFLICT" },
      { status: 409 },
    );
  }
  console.error(error);
  return NextResponse.json({ error: "Internal error" }, { status: 500 });
}
