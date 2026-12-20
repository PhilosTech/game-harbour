"use client";

import type { VariableValue } from "@/ecosystems/living-chronicles/game-state";
import type { GameVariableDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { useLocale, useTranslations } from "next-intl";
import { inputClass } from "./editor-styles";

type VariableValueInputProps = {
  variable: Pick<GameVariableDto, "kind" | "options" | "minValue" | "maxValue">;
  value: VariableValue;
  onChange: (value: VariableValue) => void;
  label: string;
};

/** Value editor matching the variable kind: number, yes/no or one of the options. */
export function VariableValueInput({ variable, value, onChange, label }: VariableValueInputProps) {
  const t = useTranslations("gameEditor");
  const locale = useLocale();

  if (variable.kind === "COUNTER") {
    return (
      <input
        type="number"
        value={typeof value === "number" ? value : 0}
        min={variable.minValue ?? undefined}
        max={variable.maxValue ?? undefined}
        onChange={(event) => onChange(Math.trunc(Number(event.target.value)))}
        aria-label={label}
        className={inputClass}
      />
    );
  }

  if (variable.kind === "FLAG") {
    return (
      <select
        value={value === true ? "true" : "false"}
        onChange={(event) => onChange(event.target.value === "true")}
        aria-label={label}
        className={inputClass}
      >
        <option value="true">{t("flagTrue")}</option>
        <option value="false">{t("flagFalse")}</option>
      </select>
    );
  }

  return (
    <select
      value={typeof value === "string" ? value : ""}
      onChange={(event) => onChange(event.target.value)}
      aria-label={label}
      className={inputClass}
    >
      <option value="" disabled>
        {t("choosePlaceholder")}
      </option>
      {variable.options.map((option) => (
        <option key={option.key} value={option.key}>
          {pickLocalizedGameText(locale, option.labelRu, option.labelEn) || option.key}
        </option>
      ))}
    </select>
  );
}
