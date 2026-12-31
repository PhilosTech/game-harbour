"use client";

import {
  DIFFICULTY_LEVELS,
  LEVEL_DEFAULTS,
} from "@/ecosystems/living-chronicles/lib/generation-settings";
import type { GenerationSettings } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useTranslations } from "next-intl";

type LevelFieldsProps = {
  settings: GenerationSettings;
  onChange: (settings: GenerationSettings) => void;
};

/** Picking a level resets the counts and focus to its defaults. */
export function LevelFields({ settings, onChange }: LevelFieldsProps) {
  const t = useTranslations("gameEditor");

  return (
    <fieldset className="grid gap-3 sm:grid-cols-2">
      <legend className="mb-2 text-xs text-muted">{t("levelTitle")}</legend>
      {DIFFICULTY_LEVELS.map((level) => (
        <label
          key={level}
          className={`flex min-h-11 cursor-pointer gap-3 rounded-xl border p-3 ${
            settings.level === level ? "border-accent" : "border-border hover:border-accent/60"
          }`}
        >
          <input
            type="radio"
            name="generation-level"
            checked={settings.level === level}
            onChange={() => onChange({ ...settings, level, ...LEVEL_DEFAULTS[level] })}
          />
          <span className="space-y-1">
            <span className="block text-sm font-medium">{t(`levels.${level}.title`)}</span>
            <span className="block text-xs text-muted">{t(`levels.${level}.hint`)}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
