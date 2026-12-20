"use client";

import type { GameEndingDto, GameStateDto, GameVariableDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { toEditorRows, type EditorRow } from "@/ecosystems/living-chronicles/lib/editor-rows";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useEditorSave } from "./use-editor-save";

export function useGameStateEditor(gameId: string, initial: GameStateDto) {
  const router = useRouter();
  const [variables, setVariables] = useState<EditorRow<GameVariableDto>[]>(() => toEditorRows(initial.variables));
  const [endings, setEndings] = useState<EditorRow<GameEndingDto>[]>(() => toEditorRows(initial.endings));
  const request = useEditorSave(initial.warnings);

  const save = async () => {
    const saved = await request.send<GameStateDto>(`/api/games/${gameId}/state`, "PUT", { variables, endings });
    if (!saved) return;
    // Fresh ids for new rows, so the next save updates instead of creating them again.
    setVariables(toEditorRows(saved.variables));
    setEndings(toEditorRows(saved.endings));
    router.refresh();
  };

  return { variables, setVariables, endings, setEndings, save, ...request };
}
