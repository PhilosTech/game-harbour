"use client";

import type { GameVariableDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useTranslations } from "next-intl";
import { moveAt, newClientId, removeAt, replaceAt, type EditorRow, type Languages } from "@/ecosystems/living-chronicles/lib/editor-rows";
import { smallButtonClass } from "./editor-styles";
import { variableShapeFor } from "./variable-defaults";
import { VariableRow } from "./variable-row";

type VariablesEditorProps = {
  variables: EditorRow<GameVariableDto>[];
  languages: Languages;
  onChange: (variables: EditorRow<GameVariableDto>[]) => void;
};

export function VariablesEditor({ variables, languages, onChange }: VariablesEditorProps) {
  const t = useTranslations("gameEditor");

  const addVariable = () =>
    onChange([
      ...variables,
      {
        clientId: newClientId(),
        key: "",
        labelRu: "",
        labelEn: "",
        visibleToPlayers: false,
        ...variableShapeFor("COUNTER"),
      },
    ]);

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <h3 className="text-sm font-medium">{t("variablesTitle")}</h3>
        <p className="text-xs text-muted">{t("variablesHint")}</p>
      </div>
      {variables.length === 0 ? <p className="text-xs text-muted">{t("variablesEmpty")}</p> : null}
      <ul className="space-y-3">
        {variables.map((variable, index) => (
          <VariableRow
            key={variable.clientId}
            index={index}
            variable={variable}
            languages={languages}
            onChange={(next) => onChange(replaceAt(variables, index, next))}
            onRemove={() => onChange(removeAt(variables, index))}
            onMove={(offset) => onChange(moveAt(variables, index, offset))}
          />
        ))}
      </ul>
      <button type="button" onClick={addVariable} disabled={variables.length >= 12} className={smallButtonClass}>
        {t("addVariable")}
      </button>
    </div>
  );
}
