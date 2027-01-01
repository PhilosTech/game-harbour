import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_MS,
  ADMIN_USERNAME,
  createAdminToken,
  getAdminPassword,
  isAdminPassword,
} from "@/lib/admin-session";
import { takeAttempt } from "@/server/rate-limit";

const LOGIN_LIMIT = { scope: "admin-login", max: 10, windowMs: 15 * 60 * 1000 };

const loginSchema = z.object({
  username: z.string().max(64),
  password: z.string().max(256),
});

const fail = (code: string, status: number) =>
  NextResponse.json({ error: code, code }, { status });

export async function POST(request: Request) {
  try {
    if (!getAdminPassword()) return fail("DISABLED", 503);
    if (!(await takeAttempt(request, LOGIN_LIMIT))) return fail("TOO_MANY", 429);

    const parsed = loginSchema.safeParse(await request.json());
    const token = createAdminToken();
    const isValid =
      parsed.success &&
      isAdminPassword(parsed.data.password) &&
      parsed.data.username.trim().toLowerCase() === ADMIN_USERNAME;
    if (!isValid || !token) return fail("INVALID", 401);

    (await cookies()).set(ADMIN_COOKIE, token, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: ADMIN_SESSION_MS / 1000,
    });
    return NextResponse.json({ data: null });
  } catch (error) {
    console.error("Admin sign-in failed", error);
    return fail("INTERNAL", 500);
  }
}

export async function DELETE() {
  (await cookies()).delete(ADMIN_COOKIE);
  return NextResponse.json({ data: null });
}
