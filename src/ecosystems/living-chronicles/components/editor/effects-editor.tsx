"use client";

import type { Effect } from "@/ecosystems/living-chronicles/game-state";
import { removeAt, replaceAt } from "@/ecosystems/living-chronicles/lib/editor-rows";
import type { GameVariableDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useTranslations } from "next-intl";
import { inputClass, removeButtonClass, smallButtonClass } from "./editor-styles";
import { defaultEffectFor } from "./variable-defaults";
import { VariableSelect } from "./variable-select";
import { VariableValueInput } from "./variable-value-input";

type EffectsEditorProps = {
  effects: Effect[];
  variables: GameVariableDto[];
  onChange: (effects: Effect[]) => void;
};

/** Effect rows: variable / add or set / value. "Add" exists only for counters. */
export function EffectsEditor({ effects, variables, onChange }: EffectsEditorProps) {
  const t = useTranslations("gameEditor");
  const byKey = new Map(variables.map((variable) => [variable.key, variable]));

  if (variables.length === 0 && effects.length === 0) {
    return <p className="text-xs text-muted">{t("effectsNeedVariables")}</p>;
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium">{t("effectsTitle")}</p>
      {effects.map((effect, index) => {
        const variable = byKey.get(effect.variableKey);
        const update = (next: Effect) => onChange(replaceAt(effects, index, next));
        return (
          <div key={index} className="grid gap-2 sm:grid-cols-[1fr_auto_1fr_auto] sm:items-center">
            <VariableSelect variables={variables} value={effect.variableKey} onChange={(next) => update(defaultEffectFor(next))} />
            <select
              value={effect.op}
              onChange={(event) =>
                update(
                  event.target.value === "add"
                    ? { variableKey: effect.variableKey, op: "add", value: 1 }
                    : { variableKey: effect.variableKey, op: "set", value: variable?.initialValue ?? 0 },
                )
              }
              aria-label={t("effectOperation")}
              className={inputClass}
            >
              {variable?.kind === "COUNTER" ? <option value="add">{t("effectOps.add")}</option> : null}
              <option value="set">{t("effectOps.set")}</option>
            </select>
            {variable ? (
              <VariableValueInput
                variable={effect.op === "add" ? { ...variable, minValue: null, maxValue: null } : variable}
                value={effect.value}
                onChange={(value) =>
                  update(effect.op === "add" ? { ...effect, value: Number(value) } : { ...effect, value })
                }
                label={t("effectValue")}
              />
            ) : (
              <span className="text-xs text-red-300">{t("unknownVariable")}</span>
            )}
            <button type="button" onClick={() => onChange(removeAt(effects, index))} className={removeButtonClass}>
              {t("remove")}
            </button>
          </div>
        );
      })}
      <button
        type="button"
        disabled={variables.length === 0 || effects.length >= 12}
        onClick={() => onChange([...effects, defaultEffectFor(variables[0])])}
        className={smallButtonClass}
      >
        {t("addEffect")}
      </button>
    </div>
  );
}
