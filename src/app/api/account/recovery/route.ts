import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import {
  getHostRecovery,
  recoveryWordSchema,
  saveRecoveryWord,
} from "@/server/host-recovery";

const bodySchema = z.object({ recoveryWord: recoveryWordSchema });

const unauthorized = () =>
  NextResponse.json({ error: "Unauthorized" }, { status: 401 });

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return unauthorized();
  return NextResponse.json(
    { data: await getHostRecovery(session.user.id) },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function PUT(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return unauthorized();
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
  await saveRecoveryWord(session.user.id, parsed.data.recoveryWord);
  return NextResponse.json({ data: null });
}
