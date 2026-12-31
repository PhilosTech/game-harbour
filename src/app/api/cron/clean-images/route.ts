import { NextResponse } from "next/server";
import { cleanUpImages } from "@/server/game-images";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Called weekly by Vercel Schedules (vercel.json), which sends CRON_SECRET as a bearer token. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const result = await cleanUpImages();
    console.info("[clean-images]", result);
    return NextResponse.json({ data: result });
  } catch (error) {
    console.error("[clean-images]", error);
    return NextResponse.json({ error: "Clean-up failed" }, { status: 500 });
  }
}
