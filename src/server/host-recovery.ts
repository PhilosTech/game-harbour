import { z } from "zod";
import { db } from "@/lib/db";
import { openText, sealText } from "@/lib/secret-box";

export const recoveryWordSchema = z.string().trim().min(3).max(64);

export async function getHostRecovery(hostId: string) {
  const host = await db.user.findUnique({
    where: { id: hostId },
    select: {
      recoveryWord: true,
      games: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { titleRu: true, titleEn: true },
      },
    },
  });
  return {
    recoveryWord: openText(host?.recoveryWord ?? null),
    lastGame: host?.games[0] ?? null,
  };
}

export type HostRecovery = Awaited<ReturnType<typeof getHostRecovery>>;

export async function saveRecoveryWord(hostId: string, word: string): Promise<void> {
  await db.user.update({
    where: { id: hostId },
    data: { recoveryWord: sealText(recoveryWordSchema.parse(word)) },
  });
}
