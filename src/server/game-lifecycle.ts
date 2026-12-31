import { GameVisibility, SessionPhase } from "@prisma/client";
import { db } from "@/lib/db";
import { deleteReleasedImages, listGameImageUrls } from "@/server/game-images";
import { assertHostOwnsGame, GameError } from "@/server/games";

/** Another host may have left a room of a public game open; after this it no longer blocks the owner. */
const ABANDONED_SESSION_MS = 24 * 60 * 60 * 1000;

/** People may be playing right now, the owner's own group or another host's. */
async function assertNobodyPlays(hostId: string, gameId: string): Promise<void> {
  const running = await db.liveSession.count({
    where: {
      gameId,
      phase: { not: SessionPhase.ENDED },
      OR: [{ hostId }, { createdAt: { gt: new Date(Date.now() - ABANDONED_SESSION_MS) } }],
    },
  });
  if (running > 0) throw new GameError("The game has a running session", "HAS_ACTIVE_SESSION");
}

/** Hides a public game from other hosts; only then can it be edited, archived or deleted. */
export async function makeGamePrivate(hostId: string, gameId: string): Promise<void> {
  await assertHostOwnsGame(hostId, gameId);
  await assertNobodyPlays(hostId, gameId);
  await db.gameTemplate.update({ where: { id: gameId }, data: { visibility: GameVisibility.PRIVATE } });
}

export async function getHostArchivedGames(hostId: string) {
  return db.gameTemplate.findMany({
    where: { hostId, archivedAt: { not: null } },
    orderBy: { archivedAt: "desc" },
    select: {
      id: true,
      titleRu: true,
      titleEn: true,
      scenes: { select: { imageUrl: true, illustrations: { select: { imageUrl: true } } } },
      _count: { select: { scenes: true, liveSessions: true } },
    },
  });
}

/** Archived games are hidden from every list and cannot be edited, copied, published or run. */
export async function archiveGame(hostId: string, gameId: string): Promise<void> {
  await assertHostOwnsGame(hostId, gameId);
  await assertNobodyPlays(hostId, gameId);
  const { count } = await db.gameTemplate.updateMany({
    where: { id: gameId, visibility: GameVisibility.PRIVATE },
    data: { archivedAt: new Date() },
  });
  if (count === 0) throw new GameError("Make the game private first", "PUBLIC_GAME");
}

export async function restoreGame(hostId: string, gameId: string): Promise<void> {
  await assertHostOwnsGame(hostId, gameId);
  await db.gameTemplate.update({ where: { id: gameId }, data: { archivedAt: null } });
}

/** Deletes the game with its scenes, played sessions and pictures. */
export async function deleteArchivedGame(hostId: string, gameId: string): Promise<void> {
  await assertHostOwnsGame(hostId, gameId);
  await assertNobodyPlays(hostId, gameId);

  const images = await listGameImageUrls(gameId);
  // The condition is repeated here in case the game was restored in another tab.
  const { count } = await db.gameTemplate.deleteMany({
    where: { id: gameId, hostId, visibility: GameVisibility.PRIVATE, archivedAt: { not: null } },
  });
  if (count === 0) throw new GameError("Only archived games can be deleted", "NOT_ARCHIVED");
  await deleteReleasedImages(images);
}
