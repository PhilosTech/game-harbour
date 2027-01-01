import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ADMIN_COOKIE, isAdminTokenValid } from "@/lib/admin-session";
import { routes } from "@/lib/routes";
import { AdminError } from "@/server/admin/admin-error";

export async function isAdmin(): Promise<boolean> {
  return isAdminTokenValid((await cookies()).get(ADMIN_COOKIE)?.value);
}

/** Call in every admin page: a layout is not re-run on client navigation. */
export async function requireAdminPage(locale: string): Promise<void> {
  if (!(await isAdmin())) redirect(routes.admin.login(locale));
}

/** Runs an admin API action and turns its errors into responses. */
export async function runAdminAction<T>(
  action: () => Promise<T>,
): Promise<NextResponse> {
  if (!(await isAdmin())) {
    return NextResponse.json(
      { error: "Unauthorized", code: "UNAUTHORIZED" },
      { status: 401 },
    );
  }
  try {
    return NextResponse.json({ data: await action() });
  } catch (error) {
    if (error instanceof AdminError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.code === "NOT_FOUND" ? 404 : 409 },
      );
    }
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }
    console.error("Admin action failed", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
