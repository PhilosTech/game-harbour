"use client";

import type { OutcomeMatch } from "@/ecosystems/living-chronicles/game-state";
import type { SceneCheckDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useTranslations } from "next-intl";
import { inputClass } from "./editor-styles";

type OutcomeMatchInputProps = {
  check: Pick<SceneCheckDto, "mode" | "die"> | null;
  match: OutcomeMatch | null;
  onChange: (match: OutcomeMatch | null) => void;
};

/** Auto-suggest rule: success / failure for skill checks, a die range for scale checks. */
export function OutcomeMatchInput({ check, match, onChange }: OutcomeMatchInputProps) {
  const t = useTranslations("gameEditor");
  if (!check) return null;

  if (check.mode === "SKILL") {
    const value = match && "result" in match ? match.result : "";
    return (
      <label className="block space-y-1">
        <span className="text-xs text-muted">{t("matchTitle")}</span>
        <select
          value={value}
          onChange={(event) =>
            onChange(event.target.value ? { result: event.target.value as "success" | "failure" } : null)
          }
          className={inputClass}
        >
          <option value="">{t("matchNone")}</option>
          <option value="success">{t("matchSuccess")}</option>
          <option value="failure">{t("matchFailure")}</option>
        </select>
      </label>
    );
  }

  const range = match && "min" in match ? match : null;
  const setBound = (field: "min" | "max", raw: string) => {
    const value = Math.trunc(Number(raw));
    const current = range ?? { min: 1, max: check.die };
    onChange({ ...current, [field]: value });
  };

  return (
    <fieldset className="space-y-1">
      <legend className="text-xs text-muted">{t("matchRange", { die: check.die })}</legend>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
        <input
          type="checkbox"
          checked={range !== null}
          onChange={(event) => onChange(event.target.checked ? { min: 1, max: check.die } : null)}
        />
        {t("matchRangeEnabled")}
      </label>
      {range ? (
        <div className="grid grid-cols-2 gap-2">
          {(["min", "max"] as const).map((field) => (
            <input
              key={field}
              type="number"
              min={1}
              max={check.die}
              value={range[field]}
              onChange={(event) => setBound(field, event.target.value)}
              aria-label={t(`matchRange${field === "min" ? "Min" : "Max"}`)}
              className={inputClass}
            />
          ))}
        </div>
      ) : null}
    </fieldset>
  );
}
