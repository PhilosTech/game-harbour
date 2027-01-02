import { GameVisibility, SessionPhase } from "@prisma/client";
import { db } from "@/lib/db";
import { coverSceneSelect } from "@/ecosystems/living-chronicles/lib/game-cover";
import { AdminError } from "@/server/admin/admin-error";
import { deleteReleasedImages, listGameImageUrls } from "@/server/game-images";

const hostSelect = { select: { username: true, displayName: true } } as const;
const runningRooms = { where: { phase: { not: SessionPhase.ENDED } } } as const;

export async function listPublicGames(query: string) {
  const contains = { contains: query.trim(), mode: "insensitive" } as const;
  return db.gameTemplate.findMany({
    where: {
      visibility: GameVisibility.PUBLIC,
      ...(query.trim()
        ? {
            OR: [
              { titleRu: contains },
              { titleEn: contains },
              { host: { username: contains } },
              { host: { displayName: contains } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      titleRu: true,
      titleEn: true,
      descriptionRu: true,
      descriptionEn: true,
      coverUrl: true,
      createdAt: true,
      host: hostSelect,
      scenes: coverSceneSelect,
      _count: { select: { scenes: true, liveSessions: runningRooms } },
    },
  });
}

export type AdminPublicGame = Awaited<ReturnType<typeof listPublicGames>>[number];

/** Null for a private game: the superadmin sees only what was published. */
export async function getPublicGame(gameId: string) {
  return db.gameTemplate.findFirst({
    where: { id: gameId, visibility: GameVisibility.PUBLIC },
    select: {
      id: true,
      titleRu: true,
      titleEn: true,
      descriptionRu: true,
      descriptionEn: true,
      createdAt: true,
      host: hostSelect,
      _count: { select: { liveSessions: runningRooms } },
      scenes: {
        orderBy: { order: "asc" },
        select: {
          id: true,
          titleRu: true,
          titleEn: true,
          contentRu: true,
          contentEn: true,
          imageUrl: true,
          illustrations: {
            where: { imageUrl: { not: null } },
            orderBy: { order: "asc" },
            select: { id: true, imageUrl: true },
          },
        },
      },
    },
  });
}

async function describePublicGame(gameId: string): Promise<string> {
  const game = await getPublicGame(gameId);
  if (!game) throw new AdminError("Public game not found", "NOT_FOUND");
  return `${game.titleRu || game.titleEn} (${game.host?.username ?? "-"})`;
}

/** Hides the game from everyone but its author. */
export async function returnGameToAuthor(gameId: string): Promise<void> {
  const target = await describePublicGame(gameId);
  await db.$transaction([
    db.gameTemplate.update({
      where: { id: gameId },
      data: { visibility: GameVisibility.PRIVATE },
    }),
    db.adminAction.create({ data: { action: "GAME_RETURNED", target } }),
  ]);
}

export async function deletePublicGame(gameId: string): Promise<void> {
  const target = await describePublicGame(gameId);
  const images = await listGameImageUrls(gameId);
  const { count } = await db.gameTemplate.deleteMany({
    where: { id: gameId, visibility: GameVisibility.PUBLIC },
  });
  if (count === 0) throw new AdminError("Public game not found", "NOT_FOUND");
  await db.adminAction.create({ data: { action: "GAME_DELETED", target } });
  await deleteReleasedImages(images);
}
