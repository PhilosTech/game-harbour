import { NextResponse } from "next/server";
import { newPasswordSchema, setPasswordByToken } from "@/server/password-reset";

const fail = (code: string, status: number) =>
  NextResponse.json({ error: code, code }, { status });

export async function POST(request: Request) {
  try {
    const parsed = newPasswordSchema.safeParse(await request.json());
    if (!parsed.success) {
      const isMismatch = parsed.error.issues.some(({ path }) =>
        path.includes("confirmPassword"),
      );
      return fail(isMismatch ? "PASSWORD_MISMATCH" : "INVALID", 400);
    }
    if (!(await setPasswordByToken(parsed.data))) return fail("LINK_INVALID", 410);
    return NextResponse.json({ data: null });
  } catch (error) {
    console.error("Password reset failed", error);
    return fail("INTERNAL", 500);
  }
}
