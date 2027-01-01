import { db } from "@/lib/db";
import { keyedHash } from "@/lib/secret-box";

const KEEP_MS = 24 * 60 * 60 * 1000;

type Limit = { scope: string; max: number; windowMs: number };

/** Counts an attempt by this client; false when the limit is used up. */
export async function takeAttempt(
  request: Request,
  { scope, max, windowMs }: Limit,
): Promise<boolean> {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const key = `${scope}:${keyedHash(ip)}`;
  const now = Date.now();

  await db.rateLimitHit.deleteMany({
    where: { createdAt: { lt: new Date(now - KEEP_MS) } },
  });
  // Written before counting, so parallel attempts cannot slip under the limit.
  await db.rateLimitHit.create({ data: { key } });
  const used = await db.rateLimitHit.count({
    where: { key, createdAt: { gt: new Date(now - windowMs) } },
  });
  return used <= max;
}
