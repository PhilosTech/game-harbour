"use client";

import type { Languages } from "@/ecosystems/living-chronicles/lib/editor-rows";
import { inputClass, textareaClass } from "./editor-styles";

type BilingualTextFieldsProps = {
  label: string;
  valueRu: string;
  valueEn: string;
  languages: Languages;
  onChange: (patch: { ru?: string; en?: string }) => void;
  onBlur?: () => void;
  multiline?: boolean;
  maxLength: number;
};

/** One input per enabled language; RU first, as in the rest of the editor. */
export function BilingualTextFields({
  label,
  valueRu,
  valueEn,
  languages,
  onChange,
  onBlur,
  multiline = false,
  maxLength,
}: BilingualTextFieldsProps) {
  const fields = [
    { lang: "ru" as const, value: valueRu, isOn: languages.ru },
    { lang: "en" as const, value: valueEn, isOn: languages.en },
  ].filter((field) => field.isOn);

  return (
    <div className="space-y-2">
      {fields.map(({ lang, value }) => {
        const fieldLabel = `${label} (${lang.toUpperCase()})`;
        const common = {
          value,
          maxLength,
          onBlur,
          placeholder: fieldLabel,
          "aria-label": fieldLabel,
        };
        return multiline ? (
          <textarea
            key={lang}
            {...common}
            rows={3}
            onChange={(event) => onChange({ [lang]: event.target.value })}
            className={textareaClass}
          />
        ) : (
          <input
            key={lang}
            {...common}
            onChange={(event) => onChange({ [lang]: event.target.value })}
            className={inputClass}
          />
        );
      })}
    </div>
  );
}
