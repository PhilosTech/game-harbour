import { GameVisibility } from "@prisma/client";
import { db } from "@/lib/db";

export async function listHosts(query: string) {
  const contains = { contains: query.trim(), mode: "insensitive" } as const;
  const hosts = await db.user.findMany({
    where: query.trim()
      ? { OR: [{ username: contains }, { displayName: contains }] }
      : {},
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      username: true,
      displayName: true,
      recoveryWord: true,
      createdAt: true,
      games: { select: { visibility: true } },
    },
  });

  return hosts.map(({ games, recoveryWord, displayName, ...host }) => {
    const publicGames = games.filter(
      ({ visibility }) => visibility === GameVisibility.PUBLIC,
    ).length;
    return {
      ...host,
      displayName: displayName ?? host.username,
      hasRecoveryWord: Boolean(recoveryWord),
      publicGames,
      privateGames: games.length - publicGames,
    };
  });
}

export type AdminHost = Awaited<ReturnType<typeof listHosts>>[number];
