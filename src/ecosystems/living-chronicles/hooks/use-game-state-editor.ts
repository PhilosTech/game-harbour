"use client";

import type { GameEndingDto, GameStateDto, GameVariableDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { toEditorRows, type EditorRow } from "@/ecosystems/living-chronicles/lib/editor-rows";
import { useState } from "react";
import { useDirty } from "./use-dirty";
import { useEditorSave } from "./use-editor-save";

export function useGameStateEditor(gameId: string, initial: GameStateDto) {
  const [variables, setVariables] = useState<EditorRow<GameVariableDto>[]>(() => toEditorRows(initial.variables));
  const [endings, setEndings] = useState<EditorRow<GameEndingDto>[]>(() => toEditorRows(initial.endings));
  const request = useEditorSave(initial.warnings);

  const { isDirty, markSaved } = useDirty({ variables, endings });

  const save = async (): Promise<boolean> => {
    const saved = await request.send<GameStateDto>(`/api/games/${gameId}/state`, "PUT", { variables, endings });
    if (!saved) return false;
    // Fresh ids for new rows, so the next save updates instead of creating them again.
    const next = { variables: toEditorRows(saved.variables), endings: toEditorRows(saved.endings) };
    setVariables(next.variables);
    setEndings(next.endings);
    markSaved(next);
    return true;
  };

  return { variables, setVariables, endings, setEndings, save, isDirty, ...request };
}
