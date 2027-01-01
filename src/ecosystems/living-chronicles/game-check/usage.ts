import { STRENGTH_TRAIT_PREFIX } from "@/ecosystems/living-chronicles/game-state";
import type { EditorGame } from "@/ecosystems/living-chronicles/types/editor-game";

export type HeroUsage = { scenes: number; pairs: number; goals: number; relations: number };

/** What the saved game ties to a hero; asked about before the hero is removed. */
export function heroUsage(game: EditorGame, hero: { id?: string; key?: string }): HeroUsage {
  const { id, key } = hero;
  if (!id || !key) return { scenes: 0, pairs: 0, goals: 0, relations: 0 };
  const strength = `${STRENGTH_TRAIT_PREFIX}${key}`;
  const { content } = game.addOns;
  const used = game.scenes.filter(
    (scene) =>
      scene.tasks.some((task) => task.heroSlotId === id) ||
      scene.checks.some((check) => check.heroSlotId === id || check.favoredSlotId === id || check.traitKey === strength),
  );
  const pairs = content.scenes.filter(({ sceneKey, pair }) => {
    const tasks = game.scenes.find((scene) => scene.sceneKey === sceneKey)?.tasks ?? [];
    return tasks.some((task) => task.key && pair.includes(task.key) && task.heroSlotId === id);
  });
  return {
    scenes: used.length,
    pairs: pairs.length,
    goals: content.goals.filter((goal) => goal.role === key).length,
    relations: game.dice.relations.filter((relation) => relation.slotAId === id || relation.slotBId === id).length,
  };
}

/** Keys of the scenes whose checks roll this shared trait. */
export function traitScenes(game: EditorGame, traitKey: string | undefined): string[] {
  if (!traitKey) return [];
  return game.scenes
    .filter((scene) => scene.checks.some((check) => check.traitKey === traitKey))
    .map((scene) => scene.sceneKey);
}
