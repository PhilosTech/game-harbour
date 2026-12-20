import type {
  Condition,
  Effect,
  VariableKind,
  VariableValue,
} from "@/ecosystems/living-chronicles/game-state";
import type { GameVariableDto } from "@/ecosystems/living-chronicles/types/game-state-dto";

/** A variable as editors use it: saved or still being edited (no id yet). */
export type VariableRef = Omit<GameVariableDto, "id">;

type VariableShape = Pick<GameVariableDto, "kind" | "minValue" | "maxValue" | "initialValue" | "options">;

export function variableShapeFor(kind: VariableKind): VariableShape {
  switch (kind) {
    case "COUNTER":
      return { kind, minValue: 0, maxValue: 6, initialValue: 0, options: [] };
    case "FLAG":
      return { kind, minValue: null, maxValue: null, initialValue: false, options: [] };
    case "CHOICE":
      return { kind, minValue: null, maxValue: null, initialValue: "", options: [] };
  }
}

/** A sensible starting value of the variable's type. */
export function defaultValueFor(variable: VariableRef): VariableValue {
  if (variable.kind === "COUNTER") return variable.minValue ?? 0;
  if (variable.kind === "FLAG") return true;
  return variable.options[0]?.key ?? "";
}

export function defaultEffectFor(variable: VariableRef): Effect {
  return variable.kind === "COUNTER"
    ? { variableKey: variable.key, op: "add", value: 1 }
    : { variableKey: variable.key, op: "set", value: defaultValueFor(variable) };
}

export function defaultConditionFor(variable: VariableRef): Condition {
  return { variableKey: variable.key, op: variable.kind === "COUNTER" ? "gte" : "eq", value: defaultValueFor(variable) };
}
