import { NextResponse } from "next/server";
import { createResetRequest, resetRequestSchema } from "@/server/password-reset";
import { takeAttempt } from "@/server/rate-limit";

const REQUEST_LIMIT = { scope: "reset-request", max: 5, windowMs: 60 * 60 * 1000 };

const fail = (code: string, status: number) =>
  NextResponse.json({ error: code, code }, { status });

export async function POST(request: Request) {
  try {
    const parsed = resetRequestSchema.safeParse(await request.json());
    if (!parsed.success) return fail("INVALID", 400);
    if (!(await takeAttempt(request, REQUEST_LIMIT))) return fail("TOO_MANY", 429);

    const token = await createResetRequest(parsed.data);
    if (!token) return fail("TOO_MANY", 429);
    return NextResponse.json({ data: { token } }, { status: 201 });
  } catch (error) {
    console.error("Reset request failed", error);
    return fail("INTERNAL", 500);
  }
}
