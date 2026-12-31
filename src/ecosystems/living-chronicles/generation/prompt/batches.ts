import type { GameSkeleton } from "../types";

export type TextBatch = { sceneKeys: string[]; endingKeys: string[] };

const PREFERRED_BATCH_SIZE = 3;

/** Evenly sized batches of 2-4 scenes (a single scene stays alone); endings go last. */
export function planTextBatches(skeleton: GameSkeleton): TextBatch[] {
  const sceneKeys = skeleton.scenes.map((scene) => scene.sceneKey);
  const endingKeys = skeleton.endings.map((ending) => ending.key);
  const count = Math.ceil(sceneKeys.length / PREFERRED_BATCH_SIZE);
  const batches: TextBatch[] = [];
  let start = 0;
  for (let index = 0; index < count; index += 1) {
    const size = Math.ceil((sceneKeys.length - start) / (count - index));
    batches.push({ sceneKeys: sceneKeys.slice(start, start + size), endingKeys: [] });
    start += size;
  }
  if (endingKeys.length === 0) return batches;
  const last = batches.at(-1);
  if (last) last.endingKeys = endingKeys;
  else batches.push({ sceneKeys: [], endingKeys });
  return batches;
}
