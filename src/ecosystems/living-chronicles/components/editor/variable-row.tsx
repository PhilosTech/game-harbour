"use client";

import type { VariableKind } from "@/ecosystems/living-chronicles/game-state";
import type { GameVariableDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { createKeyFromLabel } from "@/lib/setup-key";
import { useTranslations } from "next-intl";
import { BilingualTextFields } from "./bilingual-text-fields";
import { ChoiceOptionsEditor } from "./choice-options-editor";
import type { EditorRow, Languages } from "@/ecosystems/living-chronicles/lib/editor-rows";
import { cardClass, inputClass } from "./editor-styles";
import { KeyInput } from "./key-input";
import { RowHeader } from "./row-header";
import { variableShapeFor } from "./variable-defaults";
import { VariableValueInput } from "./variable-value-input";

const KINDS: VariableKind[] = ["COUNTER", "FLAG", "CHOICE"];

type VariableRowProps = {
  index: number;
  variable: EditorRow<GameVariableDto>;
  languages: Languages;
  onChange: (variable: EditorRow<GameVariableDto>) => void;
  onRemove: () => void;
  onMove: (offset: -1 | 1) => void;
};

export function VariableRow({ index, variable, languages, onChange, onRemove, onMove }: VariableRowProps) {
  const t = useTranslations("gameEditor");
  const update = (patch: Partial<EditorRow<GameVariableDto>>) => onChange({ ...variable, ...patch });
  const numberOrNull = (value: string) => (value === "" ? null : Math.trunc(Number(value)));

  return (
    <li className={cardClass}>
      <RowHeader title={t("variableNumber", { number: index + 1 })} onRemove={onRemove} onMove={onMove} />
      <div className="grid gap-3 md:grid-cols-2">
        <label className="block space-y-1">
          <span className="text-xs text-muted">{t("variableKind")}</span>
          <select
            value={variable.kind}
            onChange={(event) => update(variableShapeFor(event.target.value as VariableKind))}
            className={inputClass}
          >
            {KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {t(`variableKinds.${kind}`)}
              </option>
            ))}
          </select>
        </label>
        <KeyInput value={variable.key} onChange={(key) => update({ key })} />
      </div>
      <BilingualTextFields
        label={t("variableLabel")}
        valueRu={variable.labelRu}
        valueEn={variable.labelEn}
        languages={languages}
        maxLength={80}
        onChange={({ ru, en }) => update({ labelRu: ru ?? variable.labelRu, labelEn: en ?? variable.labelEn })}
        onBlur={() => {
          if (!variable.key) update({ key: createKeyFromLabel(variable, `var_${index + 1}`) });
        }}
      />
      {variable.kind === "COUNTER" ? (
        <div className="grid grid-cols-2 gap-3">
          {(["minValue", "maxValue"] as const).map((field) => (
            <label key={field} className="block space-y-1">
              <span className="text-xs text-muted">{t(field)}</span>
              <input
                type="number"
                value={variable[field] ?? ""}
                onChange={(event) => update({ [field]: numberOrNull(event.target.value) })}
                className={inputClass}
              />
            </label>
          ))}
        </div>
      ) : null}
      {variable.kind === "CHOICE" ? (
        <ChoiceOptionsEditor
          options={variable.options}
          languages={languages}
          onChange={(options) => update({ options })}
        />
      ) : null}
      <div className="grid gap-3 md:grid-cols-2 md:items-end">
        <label className="block space-y-1">
          <span className="text-xs text-muted">{t("initialValue")}</span>
          <VariableValueInput
            variable={variable}
            value={variable.initialValue}
            onChange={(initialValue) => update({ initialValue })}
            label={t("initialValue")}
          />
        </label>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={variable.visibleToPlayers}
            onChange={(event) => update({ visibleToPlayers: event.target.checked })}
          />
          {t("visibleToPlayers")}
        </label>
      </div>
    </li>
  );
}
