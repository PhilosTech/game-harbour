import type { DifficultyLevel } from "@/ecosystems/living-chronicles/game-state";

/** For games without roles; with roles the focus sets the number. */
export const GROUP_TASKS_PER_SCENE: Record<DifficultyLevel, string> = { STANDARD: "1-2", EXTENDED: "1-3" };
export const MAX_WAYS_PER_TASK = 3;
// What the server accepts for one scene.
export const MAX_CHECKS_PER_SCENE = 12;
export const MAX_OUTCOMES_PER_SCENE = 24;

// Prisma template defaults: GenerationGameData does not carry the host's own values.
export const DEFAULT_TRAIT_MAX = 3;
export const DEFAULT_STRENGTH_BONUS = 5;
export const DEFAULT_WEAKNESS_PENALTY = 3;

export const SKILL_COUNT = { min: 4, max: 8 };

export const SCENE_TEXT_LENGTH = "300-1500";
export const EPILOGUE_LENGTH = "300-1200";
