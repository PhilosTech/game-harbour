import type { DifficultyLevel } from "./types";

export const SKILL_DIE_SIDES = 20;

export const SKILL_DCS = [8, 12, 15, 18] as const;

export const SCALE_DIE_SIDES_BY_LEVEL: Record<DifficultyLevel, number> = {
  STANDARD: 6,
  EXTENDED: 10,
};

/** A game without a level is treated as standard. */
export const DEFAULT_LEVEL: DifficultyLevel = "STANDARD";

/** Applied once, however many players help. */
export const HELP_BONUS = 2;

export const NATURAL_SUCCESS = 20;

export const NATURAL_FAILURE = 1;

export const STRENGTH_TRAIT_PREFIX = "strength:";

export const VARIABLE_KEY_PATTERN = /^[a-z][a-z0-9_]*$/;
