import type { Prisma } from "@prisma/client";
import { STRENGTH_TRAIT_PREFIX } from "@/ecosystems/living-chronicles/game-state";

export type RemovedHero = { id: string; key: string; name: string };

type SceneLinks = {
  tasks: { heroSlotId: string | null }[];
  checks: { heroSlotId: string | null; favoredSlotId: string | null; traitKey: string | null }[];
};

const strengthOf = (hero: RemovedHero) => `${STRENGTH_TRAIT_PREFIX}${hero.key}`;

/** Names of the removed heroes that a scene gives a task, a roll or a strength bonus to. */
export function lostRolesOf(scene: SceneLinks, removed: RemovedHero[]): string[] {
  return removed
    .filter(
      (hero) =>
        scene.tasks.some((task) => task.heroSlotId === hero.id) ||
        scene.checks.some(
          (check) =>
            check.heroSlotId === hero.id || check.favoredSlotId === hero.id || check.traitKey === strengthOf(hero),
        ),
    )
    .map((hero) => hero.name);
}

/** Call before deleting the slots: the database then clears the links, and the marks tell the host where. */
export async function releaseRemovedHeroes(
  tx: Prisma.TransactionClient,
  gameId: string,
  removed: RemovedHero[],
): Promise<void> {
  if (removed.length === 0) return;
  const scenes = await tx.gameScene.findMany({
    where: { gameId },
    select: {
      id: true,
      lostRoles: true,
      tasks: { select: { heroSlotId: true } },
      checks: { select: { heroSlotId: true, favoredSlotId: true, traitKey: true } },
    },
  });
  for (const scene of scenes) {
    const lost = lostRolesOf(scene, removed);
    if (lost.length === 0) continue;
    await tx.gameScene.update({
      where: { id: scene.id },
      data: { lostRoles: [...new Set([...scene.lostRoles, ...lost])] },
    });
  }
  await tx.gameSceneCheck.updateMany({
    where: { scene: { gameId }, traitKey: { in: removed.map(strengthOf) } },
    data: { traitKey: null },
  });
}
