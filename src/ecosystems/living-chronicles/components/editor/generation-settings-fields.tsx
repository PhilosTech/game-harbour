"use client";

import {
  DIFFICULTY_LEVELS,
  ENDING_COUNT_MAX,
  ENDING_COUNT_MIN,
  FOCUS_HEROES,
  defaultGenerationSettings,
} from "@/ecosystems/living-chronicles/lib/generation-settings";
import type { FocusHeroes, GenerationSettings } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useTranslations } from "next-intl";
import { inputClass } from "./editor-styles";

type GenerationSettingsFieldsProps = {
  settings: GenerationSettings;
  onChange: (settings: GenerationSettings) => void;
};

const ENDING_COUNTS = Array.from(
  { length: ENDING_COUNT_MAX - ENDING_COUNT_MIN + 1 },
  (_, index) => ENDING_COUNT_MIN + index,
);

/** Level, endings and heroes in focus; picking a level resets the other two to its defaults. */
export function GenerationSettingsFields({ settings, onChange }: GenerationSettingsFieldsProps) {
  const t = useTranslations("gameEditor");

  return (
    <div className="space-y-3">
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
              onChange={() => onChange(defaultGenerationSettings(level))}
            />
            <span className="space-y-1">
              <span className="block text-sm font-medium">{t(`levels.${level}.title`)}</span>
              <span className="block text-xs text-muted">{t(`levels.${level}.hint`)}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-2">
          <span className="text-xs text-muted">{t("endingCount")}</span>
          <select
            value={settings.endingCount}
            onChange={(event) => onChange({ ...settings, endingCount: Number(event.target.value) })}
            className={inputClass}
          >
            {ENDING_COUNTS.map((count) => (
              <option key={count} value={count}>
                {count}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-2">
          <span className="text-xs text-muted">{t("focusHeroesTitle")}</span>
          <select
            value={settings.focusHeroes}
            onChange={(event) => onChange({ ...settings, focusHeroes: event.target.value as FocusHeroes })}
            className={inputClass}
          >
            {FOCUS_HEROES.map((focus) => (
              <option key={focus} value={focus}>
                {t(`focusHeroes.${focus}`)}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
