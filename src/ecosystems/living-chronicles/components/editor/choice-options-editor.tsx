"use client";

import type { ChoiceOption } from "@/ecosystems/living-chronicles/game-state";
import { createKeyFromLabel } from "@/lib/setup-key";
import { useTranslations } from "next-intl";
import { BilingualTextFields } from "./bilingual-text-fields";
import { removeAt, replaceAt, type Languages } from "@/ecosystems/living-chronicles/lib/editor-rows";
import { cardClass, smallButtonClass } from "./editor-styles";
import { KeyInput } from "./key-input";
import { RowHeader } from "./row-header";

type ChoiceOptionsEditorProps = {
  options: ChoiceOption[];
  languages: Languages;
  onChange: (options: ChoiceOption[]) => void;
};

export function ChoiceOptionsEditor({ options, languages, onChange }: ChoiceOptionsEditorProps) {
  const t = useTranslations("gameEditor");
  const update = (index: number, patch: Partial<ChoiceOption>) =>
    onChange(replaceAt(options, index, { ...options[index], ...patch }));

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium">{t("choiceOptions")}</p>
      {options.map((option, index) => (
        <div key={index} className={cardClass}>
          <RowHeader title={t("optionNumber", { number: index + 1 })} onRemove={() => onChange(removeAt(options, index))} />
          <BilingualTextFields
            label={t("optionLabel")}
            valueRu={option.labelRu}
            valueEn={option.labelEn}
            languages={languages}
            maxLength={80}
            onChange={({ ru, en }) => update(index, { labelRu: ru ?? option.labelRu, labelEn: en ?? option.labelEn })}
            onBlur={() => {
              if (!option.key) update(index, { key: createKeyFromLabel(option, `option_${index + 1}`) });
            }}
          />
          <KeyInput value={option.key} onChange={(key) => update(index, { key })} />
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...options, { key: "", labelRu: "", labelEn: "" }])}
        disabled={options.length >= 12}
        className={smallButtonClass}
      >
        {t("addOption")}
      </button>
    </div>
  );
}
