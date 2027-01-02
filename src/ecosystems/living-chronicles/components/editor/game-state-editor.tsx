"use client";

import { SaveButton } from "@/ecosystems/living-chronicles/components/stages/save-button";
import type { Languages } from "@/ecosystems/living-chronicles/lib/editor-rows";
import { useGameStateEditor } from "@/ecosystems/living-chronicles/hooks/use-game-state-editor";
import { useUnsavedEntry } from "@/ecosystems/living-chronicles/hooks/use-unsaved";
import type { ImportProblem } from "@/ecosystems/living-chronicles/generation/types";
import type { EditorGame } from "@/ecosystems/living-chronicles/types/editor-game";
import { useTranslations } from "next-intl";
import { ProblemList } from "../generation/problem-list";
import { EndingsEditor } from "./endings-editor";
import { SaveFeedback } from "./save-feedback";
import { VariablesEditor } from "./variables-editor";

type GameStateEditorProps = {
  game: EditorGame;
  languages: Languages;
  problems: ImportProblem[];
  onSaved: () => void;
};

/** "Game state" section: variables and endings, saved and validated together. */
export function GameStateEditor({ game, languages, problems, onSaved }: GameStateEditorProps) {
  const t = useTranslations("gameEditor");
  const editor = useGameStateEditor(game.id, game.gameState);
  const keyedVariables = editor.variables.filter((variable) => variable.key);
  const save = async () => {
    const ok = await editor.save();
    if (ok) onSaved();
    return ok;
  };
  useUnsavedEntry("state", { isDirty: editor.isDirty, canSave: true, save });

  return (
    <section className="space-y-6">
      <p className="text-sm text-muted">{t("stateHint")}</p>
      <VariablesEditor variables={editor.variables} languages={languages} onChange={editor.setVariables} />
      <EndingsEditor
        endings={editor.endings}
        variables={keyedVariables}
        languages={languages}
        onChange={editor.setEndings}
      />
      <SaveButton
        isSaving={editor.isSaving}
        onClick={() => void save()}
        className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-5 text-sm font-medium hover:border-accent disabled:opacity-60"
      >
        {t("saveState")}
      </SaveButton>
      <SaveFeedback error={editor.error} issues={editor.issues} warnings={editor.warnings} isSaved={editor.isSaved} />
      <ProblemList problems={problems} sceneKeys={[]} />
    </section>
  );
}
