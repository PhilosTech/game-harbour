import type { GameSkeleton, GameTexts } from "../types";

/**
 * Drops texts that no longer fit the skeleton, so they are requested again.
 * `previous` is given when the skeleton was replaced: then only texts of unchanged items survive.
 */
export function pruneTexts(texts: GameTexts, skeleton: GameSkeleton, previous: GameSkeleton | null = null): GameTexts {
  const isSame = <T>(before: T | undefined, after: T) => !previous || JSON.stringify(before) === JSON.stringify(after);

  return {
    scenes: texts.scenes.flatMap((written) => {
      const scene = skeleton.scenes.find((item) => item.sceneKey === written.sceneKey);
      if (!scene || !isSame(previous?.scenes.find((item) => item.sceneKey === written.sceneKey), scene)) return [];
      const keys = scene.outcomes.map((outcome) => outcome.key);
      const outcomes = written.outcomes.filter((outcome) => keys.includes(outcome.key));
      const isComplete = keys.every((key) => outcomes.some((outcome) => outcome.key === key));
      return isComplete ? [{ ...written, outcomes }] : [];
    }),
    endings: texts.endings.filter((written) => {
      const ending = skeleton.endings.find((item) => item.key === written.key);
      return Boolean(ending) && isSame(previous?.endings.find((item) => item.key === written.key), ending);
    }),
  };
}
