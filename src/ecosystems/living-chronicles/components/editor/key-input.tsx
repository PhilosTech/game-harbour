"use client";

import { useTranslations } from "next-intl";
import { inputClass } from "./editor-styles";

type KeyInputProps = {
  value: string;
  onChange: (value: string) => void;
  label?: string;
};

/** Latin key that outcomes, conditions and AI import refer to. */
export function KeyInput({ value, onChange, label }: KeyInputProps) {
  const t = useTranslations("gameEditor");
  return (
    <label className="block space-y-1">
      <span className="text-xs text-muted">{label ?? t("key")}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value.toLowerCase())}
        maxLength={48}
        pattern="[a-z][a-z0-9_]*"
        title={t("keyHint")}
        placeholder={t("keyPlaceholder")}
        className={`${inputClass} font-mono`}
      />
    </label>
  );
}
