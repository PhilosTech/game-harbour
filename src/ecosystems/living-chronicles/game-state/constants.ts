import type { DifficultyLevel } from "./types";

export const SKILL_DIE_SIDES = 20;

export const SKILL_DCS = [8, 12, 15, 18] as const;

export const SCALE_DIE_SIDES_BY_LEVEL: Record<DifficultyLevel, number> = {
  STANDARD: 6,
  EXTENDED: 10,
};

/** A game without a level is treated as standard. */
export const DEFAULT_LEVEL: DifficultyLevel = "STANDARD";

export const HIDDEN_DIE_SIDES = 12;

/** Flat help when it brings no die; applied once, however many players help. */
export const HELP_BONUS = 2;

/** Flat help when the bonus die already comes from another source. */
export const HELP_ON_TOP_BONUS = 1;

/** Flat bonus for doing the task of a role nobody took: keeps the odds of a small table close to a full one. */
export const STAND_IN_BONUS = 4;

export const NATURAL_SUCCESS = 20;

export const NATURAL_FAILURE = 1;

export const STRENGTH_TRAIT_PREFIX = "strength:";

export const VARIABLE_KEY_PATTERN = /^[a-z][a-z0-9_]*$/;
