import type { DifficultyLevel } from "@/ecosystems/living-chronicles/game-state";
import type { GameSkeleton } from "../types";

/**
 * What "replace" overwrites besides scenes and state. An answer without skills (format v2)
 * keeps the game's own; relations are never touched on the standard level.
 */
export function replacedDice(skeleton: GameSkeleton, level: DifficultyLevel) {
  const skills = skeleton.skillTags.length > 0;
  return { skills, relations: level === "EXTENDED" && (skills || skeleton.relations.length > 0) };
}
