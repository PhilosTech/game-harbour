"use client";

import type { GameEndingDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useTranslations } from "next-intl";
import { moveAt, newClientId, removeAt, replaceAt, type EditorRow, type Languages } from "@/ecosystems/living-chronicles/lib/editor-rows";
import { smallButtonClass } from "./editor-styles";
import { EndingRow } from "./ending-row";
import type { VariableRef } from "./variable-defaults";

type EndingsEditorProps = {
  endings: EditorRow<GameEndingDto>[];
  variables: VariableRef[];
  languages: Languages;
  onChange: (endings: EditorRow<GameEndingDto>[]) => void;
};

export function EndingsEditor({ endings, variables, languages, onChange }: EndingsEditorProps) {
  const t = useTranslations("gameEditor");

  const addEnding = () =>
    onChange([
      ...endings,
      {
        clientId: newClientId(),
        key: "",
        titleRu: "",
        titleEn: "",
        conditions: [],
        // The first ending added is the fallback; exactly one is required.
        isFallback: !endings.some((ending) => ending.isFallback),
        leaningRu: "",
        leaningEn: "",
        epilogueRu: "",
        epilogueEn: "",
      },
    ]);

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <h3 className="text-sm font-medium">{t("endingsTitle")}</h3>
        <p className="text-xs text-muted">{t("endingsHint")}</p>
      </div>
      {endings.length === 0 ? <p className="text-xs text-muted">{t("endingsEmpty")}</p> : null}
      <ul className="space-y-3">
        {endings.map((ending, index) => (
          <EndingRow
            key={ending.clientId}
            index={index}
            ending={ending}
            variables={variables}
            languages={languages}
            onChange={(next) => onChange(replaceAt(endings, index, next))}
            onRemove={() => onChange(removeAt(endings, index))}
            onMove={(offset) => onChange(moveAt(endings, index, offset))}
          />
        ))}
      </ul>
      <button type="button" onClick={addEnding} disabled={endings.length >= 8} className={smallButtonClass}>
        {t("addEnding")}
      </button>
    </div>
  );
}
