import type { Prisma } from "@prisma/client";
import { ecosystems } from "@/ecosystems/registry";

/** Prisma select for the first scene that has a picture. */
export const coverSceneSelect = {
  where: {
    OR: [
      { imageUrl: { not: null } },
      { illustrations: { some: { imageUrl: { not: null } } } },
    ],
  },
  orderBy: { order: "asc" },
  take: 1,
  select: {
    imageUrl: true,
    illustrations: {
      where: { imageUrl: { not: null } },
      orderBy: { order: "asc" },
      take: 1,
      select: { imageUrl: true },
    },
  },
} satisfies Prisma.GameTemplate$scenesArgs;

type GameWithCover = {
  coverUrl: string | null;
  scenes: {
    imageUrl: string | null;
    illustrations: { imageUrl: string | null }[];
  }[];
};

const FALLBACK_COVER =
  ecosystems.find(({ slug }) => slug === "living-chronicles")?.cover ?? "";

/** Illustrations come before backgrounds: they are landscape, like the card. */
export function pickGameCover({ coverUrl, scenes }: GameWithCover): string {
  const scene = scenes[0];
  return (
    coverUrl ||
    scene?.illustrations[0]?.imageUrl ||
    scene?.imageUrl ||
    FALLBACK_COVER
  );
}
