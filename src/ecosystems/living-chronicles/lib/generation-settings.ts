import { z } from "zod";
import { DEFAULT_LEVEL, type DifficultyLevel } from "@/ecosystems/living-chronicles/game-state";
import type { FocusHeroes, GenerationSettings } from "@/ecosystems/living-chronicles/types/game-state-dto";

export const DIFFICULTY_LEVELS = ["STANDARD", "EXTENDED"] as const satisfies readonly DifficultyLevel[];
export const FOCUS_HEROES = ["ONE", "FEW", "MOST", "ALL"] as const satisfies readonly FocusHeroes[];
export const ENDING_COUNT_MIN = 2;
export const ENDING_COUNT_MAX = 4;

export const LEVEL_DEFAULTS: Record<DifficultyLevel, Omit<GenerationSettings, "level">> = {
  STANDARD: { endingCount: 3, focusHeroes: "FEW" },
  EXTENDED: { endingCount: 4, focusHeroes: "MOST" },
};

export const generationSettingsSchema = z.object({
  level: z.enum(DIFFICULTY_LEVELS),
  endingCount: z.number().int().min(ENDING_COUNT_MIN).max(ENDING_COUNT_MAX),
  focusHeroes: z.enum(FOCUS_HEROES),
});

export function defaultGenerationSettings(level: DifficultyLevel = DEFAULT_LEVEL): GenerationSettings {
  return { level, ...LEVEL_DEFAULTS[level] };
}

/** Reads the stored JSON; missing or broken fields fall back to the level defaults. */
export function readGenerationSettings(stored: unknown): GenerationSettings {
  const record = typeof stored === "object" && stored !== null ? (stored as Record<string, unknown>) : {};
  const level = z.enum(DIFFICULTY_LEVELS).safeParse(record.level);
  const defaults = defaultGenerationSettings(level.success ? level.data : DEFAULT_LEVEL);
  const parsed = generationSettingsSchema.partial().safeParse(record);
  return { ...defaults, ...(parsed.success ? stripUndefined(parsed.data) : {}) };
}

/** Level of a game; a game without saved settings is standard. */
export function readGameLevel(stored: unknown): DifficultyLevel | null {
  const level = z.enum(DIFFICULTY_LEVELS).safeParse(
    typeof stored === "object" && stored !== null ? (stored as Record<string, unknown>).level : undefined,
  );
  return level.success ? level.data : null;
}

function stripUndefined<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as Partial<T>;
}
