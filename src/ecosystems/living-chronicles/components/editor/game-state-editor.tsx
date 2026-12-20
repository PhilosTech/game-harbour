"use client";

import type { Languages } from "@/ecosystems/living-chronicles/lib/editor-rows";
import { useGameStateEditor } from "@/ecosystems/living-chronicles/hooks/use-game-state-editor";
import type { GameStateDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useTranslations } from "next-intl";
import { EndingsEditor } from "./endings-editor";
import { SaveFeedback } from "./save-feedback";
import { VariablesEditor } from "./variables-editor";

type GameStateEditorProps = {
  gameId: string;
  initialState: GameStateDto;
  languages: Languages;
};

/** "Game state" section: variables and endings, saved and validated together. */
export function GameStateEditor({ gameId, initialState, languages }: GameStateEditorProps) {
  const t = useTranslations("gameEditor");
  const editor = useGameStateEditor(gameId, initialState);
  const keyedVariables = editor.variables.filter((variable) => variable.key);

  return (
    <section className="space-y-6 rounded-2xl border border-border bg-card p-5">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{t("stateTitle")}</h2>
        <p className="text-sm text-muted">{t("stateHint")}</p>
      </div>
      <VariablesEditor variables={editor.variables} languages={languages} onChange={editor.setVariables} />
      <EndingsEditor
        endings={editor.endings}
        variables={keyedVariables}
        languages={languages}
        onChange={editor.setEndings}
      />
      <SaveFeedback error={editor.error} issues={editor.issues} warnings={editor.warnings} isSaved={editor.isSaved} />
      <button
        type="button"
        onClick={editor.save}
        disabled={editor.isSaving}
        className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-5 text-sm font-medium hover:border-accent disabled:opacity-60"
      >
        {editor.isSaving ? "..." : t("saveState")}
      </button>
    </section>
  );
}
