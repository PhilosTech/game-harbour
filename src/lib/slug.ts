import { db } from "@/lib/db";
import { slugify } from "@/lib/slugify";

export async function createUniqueGameSlug(baseTitle: string): Promise<string> {
  const base = slugify(baseTitle) || "game";
  let suffix = 0;

  while (suffix < 100) {
    const slug = suffix === 0 ? base : `${base}-${suffix}`;
    const existing = await db.gameTemplate.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (!existing) {
      return slug;
    }
    suffix += 1;
  }

  return `${base}-${Date.now()}`;
}
