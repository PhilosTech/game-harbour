"use client";

import type { Condition, ConditionOp } from "@/ecosystems/living-chronicles/game-state";
import { useTranslations } from "next-intl";
import { removeAt, replaceAt } from "@/ecosystems/living-chronicles/lib/editor-rows";
import { inputClass, removeButtonClass, smallButtonClass } from "./editor-styles";
import { defaultConditionFor, type VariableRef } from "./variable-defaults";
import { VariableSelect } from "./variable-select";
import { VariableValueInput } from "./variable-value-input";

const EQUALITY_OPS: ConditionOp[] = ["eq", "neq"];
const COUNTER_OPS: ConditionOp[] = ["eq", "neq", "gte", "lte", "gt", "lt"];

type ConditionsEditorProps = {
  conditions: Condition[];
  variables: VariableRef[];
  onChange: (conditions: Condition[]) => void;
};

/** "All of" builder: variable / operator / value rows. */
export function ConditionsEditor({ conditions, variables, onChange }: ConditionsEditorProps) {
  const t = useTranslations("gameEditor");
  const byKey = new Map(variables.map((variable) => [variable.key, variable]));

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium">{t("conditionsTitle")}</p>
      {conditions.length === 0 ? <p className="text-xs text-muted">{t("conditionsEmpty")}</p> : null}
      {conditions.map((condition, index) => {
        const variable = byKey.get(condition.variableKey);
        const ops = variable?.kind === "COUNTER" ? COUNTER_OPS : EQUALITY_OPS;
        const update = (next: Condition) => onChange(replaceAt(conditions, index, next));
        return (
          <div key={index} className="grid gap-2 sm:grid-cols-[1fr_auto_1fr_auto] sm:items-center">
            <VariableSelect
              variables={variables}
              value={condition.variableKey}
              onChange={(next) => update(defaultConditionFor(next))}
            />
            <select
              value={condition.op}
              onChange={(event) => update({ ...condition, op: event.target.value as ConditionOp })}
              aria-label={t("conditionOperator")}
              className={inputClass}
            >
              {ops.map((op) => (
                <option key={op} value={op}>
                  {t(`operators.${op}`)}
                </option>
              ))}
            </select>
            {variable ? (
              <VariableValueInput
                variable={variable}
                value={condition.value}
                onChange={(value) => update({ ...condition, value })}
                label={t("conditionValue")}
              />
            ) : (
              <span className="text-xs text-red-300">{t("unknownVariable")}</span>
            )}
            <button type="button" onClick={() => onChange(removeAt(conditions, index))} className={removeButtonClass}>
              {t("remove")}
            </button>
          </div>
        );
      })}
      <button
        type="button"
        disabled={variables.length === 0 || conditions.length >= 12}
        onClick={() => onChange([...conditions, defaultConditionFor(variables[0])])}
        className={smallButtonClass}
      >
        {t("addCondition")}
      </button>
    </div>
  );
}
