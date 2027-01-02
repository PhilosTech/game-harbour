import type { Prisma } from "@prisma/client";

/** Scenes, variables and endings are separate rows, so saving them leaves the game's own "updated" date as it was. */
export async function touchGame(client: Prisma.TransactionClient, gameId: string): Promise<void> {
  await client.gameTemplate.update({ where: { id: gameId }, data: { updatedAt: new Date() } });
}
