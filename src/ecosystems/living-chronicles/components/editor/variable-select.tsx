"use client";

import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { useLocale, useTranslations } from "next-intl";
import { inputClass } from "./editor-styles";
import type { VariableRef } from "./variable-defaults";

type VariableSelectProps = {
  variables: VariableRef[];
  value: string;
  onChange: (variable: VariableRef) => void;
};

export function VariableSelect({ variables, value, onChange }: VariableSelectProps) {
  const t = useTranslations("gameEditor");
  const locale = useLocale();
  const isKnown = variables.some((variable) => variable.key === value);

  return (
    <select
      value={value}
      onChange={(event) => {
        const variable = variables.find((item) => item.key === event.target.value);
        if (variable) onChange(variable);
      }}
      aria-label={t("variable")}
      className={inputClass}
    >
      {isKnown ? null : <option value={value}>{value || t("choosePlaceholder")}</option>}
      {variables.map((variable) => (
        <option key={variable.key} value={variable.key}>
          {pickLocalizedGameText(locale, variable.labelRu, variable.labelEn) || variable.key}
        </option>
      ))}
    </select>
  );
}
