"use client";

import * as limits from "@/ecosystems/living-chronicles/lib/generation-settings";
import type { FocusHeroes, GenerationSettings } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { inputClass, textareaClass } from "../editor/editor-styles";
import { LevelFields } from "./level-fields";

type SettingsStepProps = {
  settings: GenerationSettings;
  onChange: (settings: GenerationSettings) => void;
  /** Shown right under the level. */
  children?: ReactNode;
};

const range = (min: number, max: number) => Array.from({ length: max - min + 1 }, (_, index) => min + index);

const COUNTS = [
  { name: "sceneCount", values: range(limits.SCENE_COUNT_MIN, limits.SCENE_COUNT_MAX) },
  { name: "endingCount", values: range(limits.ENDING_COUNT_MIN, limits.ENDING_COUNT_MAX) },
  { name: "variableCount", values: range(limits.VARIABLE_COUNT_MIN, limits.VARIABLE_COUNT_MAX) },
] as const;

export function SettingsStep({ settings, onChange, children }: SettingsStepProps) {
  const t = useTranslations("generation.settings");
  const te = useTranslations("gameEditor");

  const toggleLanguage = (language: "ru" | "en") => {
    const next = limits.LANGUAGES.filter((item) => settings.languages.includes(item) !== (item === language));
    if (next.length > 0) onChange({ ...settings, languages: [...next] });
  };

  return (
    <div className="space-y-3">
      <LevelFields settings={settings} onChange={onChange} />
      {children}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {COUNTS.map(({ name, values }) => (
          <label key={name} className="block space-y-2">
            <span className="text-xs text-muted">{t(name)}</span>
            <select
              value={settings[name]}
              onChange={(event) => onChange({ ...settings, [name]: Number(event.target.value) })}
              className={inputClass}
            >
              {values.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
        ))}
        <label className="block space-y-2">
          <span className="text-xs text-muted">{t("durationMinutes")}</span>
          <input
            type="number"
            min={limits.DURATION_MIN}
            max={limits.DURATION_MAX}
            // Uncontrolled so a value can be typed digit by digit; it is clamped on leaving the field.
            key={settings.durationMinutes}
            defaultValue={settings.durationMinutes}
            onBlur={(event) => {
              const minutes = Math.round(Number(event.target.value)) || settings.durationMinutes;
              const clamped = Math.min(limits.DURATION_MAX, Math.max(limits.DURATION_MIN, minutes));
              event.target.value = String(clamped);
              onChange({ ...settings, durationMinutes: clamped });
            }}
            className={inputClass}
          />
        </label>
        <label className="block space-y-2">
          <span className="text-xs text-muted">{te("focusHeroesTitle")}</span>
          <select
            value={settings.focusHeroes}
            onChange={(event) => onChange({ ...settings, focusHeroes: event.target.value as FocusHeroes })}
            className={inputClass}
          >
            {limits.FOCUS_HEROES.map((focus) => (
              <option key={focus} value={focus}>
                {te(`focusHeroes.${focus}`)}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="space-y-2">
          <legend className="text-xs text-muted">{t("languages")}</legend>
          <div className="flex flex-wrap gap-4">
            {limits.LANGUAGES.map((language) => (
              <label key={language} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={settings.languages.includes(language)}
                  onChange={() => toggleLanguage(language)}
                />
                {t(`language.${language}`)}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      {(["plot", "wishes"] as const).map((name) => (
        <label key={name} className="block space-y-2">
          <span className="text-xs text-muted">{t(name)}</span>
          <textarea
            value={settings[name]}
            onChange={(event) => onChange({ ...settings, [name]: event.target.value })}
            rows={3}
            maxLength={limits.BRIEF_MAX_LENGTH}
            placeholder={t(`${name}Placeholder`)}
            className={textareaClass}
          />
        </label>
      ))}
    </div>
  );
}
