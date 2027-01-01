import { z } from "zod";
import { DEFAULT_LEVEL, type DifficultyLevel } from "@/ecosystems/living-chronicles/game-state";
import type { FocusHeroes, GenerationSettings } from "@/ecosystems/living-chronicles/types/game-state-dto";

export const DIFFICULTY_LEVELS = ["STANDARD", "EXTENDED"] as const satisfies readonly DifficultyLevel[];
export const FOCUS_HEROES = ["AUTO", "ONE", "FEW", "MOST", "ALL"] as const satisfies readonly FocusHeroes[];
export const ENDING_COUNT_MIN = 2;
export const ENDING_COUNT_MAX = 8;
export const SCENE_COUNT_MIN = 3;
export const SCENE_COUNT_MAX = 12;
export const DURATION_MIN = 30;
export const DURATION_MAX = 180;
export const VARIABLE_COUNT_MIN = 2;
export const VARIABLE_COUNT_MAX = 4;
export const BRIEF_MAX_LENGTH = 4000;
export const LANGUAGES = ["ru", "en"] as const;

type LevelDefaults = Pick<GenerationSettings, "sceneCount" | "variableCount" | "endingCount" | "focusHeroes">;

export const LEVEL_DEFAULTS: Record<DifficultyLevel, LevelDefaults> = {
  STANDARD: { sceneCount: 6, variableCount: 3, endingCount: 3, focusHeroes: "AUTO" },
  EXTENDED: { sceneCount: 9, variableCount: 4, endingCount: 4, focusHeroes: "AUTO" },
};

const integer = (min: number, max: number) => z.number().int().min(min).max(max);

export const generationSettingsSchema = z.object({
  level: z.enum(DIFFICULTY_LEVELS),
  sceneCount: integer(SCENE_COUNT_MIN, SCENE_COUNT_MAX),
  durationMinutes: integer(DURATION_MIN, DURATION_MAX),
  endingCount: integer(ENDING_COUNT_MIN, ENDING_COUNT_MAX),
  variableCount: integer(VARIABLE_COUNT_MIN, VARIABLE_COUNT_MAX),
  focusHeroes: z.enum(FOCUS_HEROES),
  languages: z.array(z.enum(LANGUAGES)).min(1).max(LANGUAGES.length),
  plot: z.string().max(BRIEF_MAX_LENGTH),
  wishes: z.string().max(BRIEF_MAX_LENGTH),
});

export function defaultGenerationSettings(level: DifficultyLevel = DEFAULT_LEVEL): GenerationSettings {
  return {
    level,
    ...LEVEL_DEFAULTS[level],
    durationMinutes: 75,
    languages: [...LANGUAGES],
    plot: "",
    wishes: "",
  };
}

/** Reads the stored JSON; each missing or broken field falls back to its level default. */
export function readGenerationSettings(stored: unknown): GenerationSettings {
  const record = typeof stored === "object" && stored !== null ? (stored as Record<string, unknown>) : {};
  const level = z.enum(DIFFICULTY_LEVELS).safeParse(record.level);
  const defaults = defaultGenerationSettings(level.success ? level.data : DEFAULT_LEVEL);
  const fields = Object.entries(generationSettingsSchema.shape).map(([name, schema]) => {
    const parsed = schema.safeParse(record[name]);
    return [name, parsed.success ? parsed.data : defaults[name as keyof GenerationSettings]];
  });
  return Object.fromEntries(fields) as GenerationSettings;
}

/** Level of a game; a game without saved settings is standard. */
export function readGameLevel(stored: unknown): DifficultyLevel | null {
  const level = z.enum(DIFFICULTY_LEVELS).safeParse(
    typeof stored === "object" && stored !== null ? (stored as Record<string, unknown>).level : undefined,
  );
  return level.success ? level.data : null;
}

/** A game played without roles, where every task is for the whole group. */
export function readIsWithoutRoles(stored: unknown, heroCount: number, sceneCount: number): boolean {
  if (heroCount > 0) return false;
  const value =
    typeof stored === "object" && stored !== null ? (stored as Record<string, unknown>).isWithoutRoles : undefined;
  // Games made before this choice existed: scenes without roles mean it was made.
  return typeof value === "boolean" ? value : sceneCount > 0;
}

/** Planned length in minutes; null when the host never saved it. */
export function readSavedDuration(stored: unknown): number | null {
  const duration = generationSettingsSchema.shape.durationMinutes.safeParse(
    typeof stored === "object" && stored !== null ? (stored as Record<string, unknown>).durationMinutes : undefined,
  );
  return duration.success ? duration.data : null;
}
