"use client";

import type { HiddenRow } from "@/ecosystems/living-chronicles/game-state";
import type { Languages } from "@/ecosystems/living-chronicles/lib/editor-rows";
import type { GameVariableDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { useLocale, useTranslations } from "next-intl";
import { BilingualTextFields } from "./bilingual-text-fields";
import { cardClass, inputClass } from "./editor-styles";
import { RowHeader } from "./row-header";
import { SelectField } from "./select-field";

type HiddenRowFieldsProps = {
  index: number;
  row: HiddenRow;
  variables: GameVariableDto[];
  languages: Languages;
  onChange: (row: HiddenRow) => void;
  onRemove: () => void;
};

export function HiddenRowFields({ index, row, variables, languages, onChange, onRemove }: HiddenRowFieldsProps) {
  const t = useTranslations("diceEditor");
  const locale = useLocale();
  const update = (patch: Partial<HiddenRow>) => onChange({ ...row, ...patch });
  // One select covers "no effect" and +1/-1 of a counter: "heat:-1".
  const effect = row.effects[0];
  const effectValue = effect ? `${effect.variableKey}:${String(effect.value)}` : "";
  const effectOptions: [string, string][] = [
    ["", t("effectNone")],
    ...variables
      .filter((variable) => variable.kind === "COUNTER" && variable.key)
      .flatMap((variable) => {
        const name = pickLocalizedGameText(locale, variable.labelRu, variable.labelEn) || variable.key;
        return [1, -1].map((value): [string, string] => [`${variable.key}:${value}`, `${name} ${value > 0 ? "+1" : "-1"}`]);
      }),
  ];
  if (effectValue && !effectOptions.some(([value]) => value === effectValue)) {
    effectOptions.push([effectValue, t("effectMissing", { key: effect.variableKey })]);
  }

  return (
    <li className={cardClass}>
      <RowHeader title={t("hiddenRowNumber", { number: index + 1 })} onRemove={onRemove} />
      <div className="grid grid-cols-2 gap-3">
        {(["min", "max"] as const).map((field) => (
          <label key={field} className="block space-y-1">
            <span className="text-xs text-muted">{t(field)}</span>
            <input
              type="number"
              min={1}
              max={12}
              value={row[field] || ""}
              onChange={(event) => update({ [field]: Math.trunc(Number(event.target.value)) })}
              className={inputClass}
            />
          </label>
        ))}
      </div>
      <BilingualTextFields
        label={t("hiddenText")}
        valueRu={row.textRu}
        valueEn={row.textEn}
        languages={languages}
        maxLength={2000}
        multiline
        onChange={({ ru, en }) => update({ textRu: ru ?? row.textRu, textEn: en ?? row.textEn })}
      />
      <SelectField
        label={t("effect")}
        value={effectValue}
        options={effectOptions}
        onChange={(next) => {
          const [variableKey, value] = next.split(":");
          update({ effects: next ? [{ variableKey, op: "add", value: Number(value) }] : [] });
        }}
      />
    </li>
  );
}
