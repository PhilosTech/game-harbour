"use client";

import { toDiceDraft, toDiceInput, type DiceDraft } from "@/ecosystems/living-chronicles/lib/dice-draft";
import type { GameDiceDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useState } from "react";
import { useDirty } from "./use-dirty";
import { useEditorSave } from "./use-editor-save";

export function useDiceEditor(gameId: string, initial: GameDiceDto, slotIds: string[]) {
  const [draft, setDraft] = useState(() => toDiceDraft(initial));
  const request = useEditorSave(initial.warnings);
  const update = (patch: Partial<DiceDraft>) => setDraft((current) => ({ ...current, ...patch }));

  const { isDirty, markSaved } = useDirty(draft);

  const save = async (): Promise<boolean> => {
    const saved = await request.send<GameDiceDto>(`/api/games/${gameId}/dice`, "PUT", toDiceInput(draft, slotIds));
    if (!saved) return false;
    // Saved ids replace client ones, so the next save updates these skills.
    const next = toDiceDraft(saved);
    setDraft(next);
    markSaved(next);
    return true;
  };

  return { draft, update, save, isDirty, ...request };
}
