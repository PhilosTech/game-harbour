import type { DifficultyLevel } from "@/ecosystems/living-chronicles/game-state";

export const CHECKS_PER_GAME: Record<DifficultyLevel, string> = { STANDARD: "3-4", EXTENDED: "5-7" };

// Prisma template defaults: GenerationGameData does not carry the host's own values.
export const DEFAULT_TRAIT_MAX = 3;
export const DEFAULT_STRENGTH_BONUS = 5;
export const DEFAULT_WEAKNESS_PENALTY = 3;

export const SKILL_COUNT = { min: 4, max: 8 };

export const SCENE_TEXT_LENGTH = "600-900";
export const EPILOGUE_LENGTH = "400-700";

/** Outcome group of a group decision; the scene editor uses the same name. */
export const DECISION_GROUP = "choice";
