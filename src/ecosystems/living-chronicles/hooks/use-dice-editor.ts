"use client";

import { toDiceDraft, toDiceInput, type DiceDraft } from "@/ecosystems/living-chronicles/lib/dice-draft";
import type { GameDiceDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useEditorSave } from "./use-editor-save";

export function useDiceEditor(gameId: string, initial: GameDiceDto, slotIds: string[]) {
  const router = useRouter();
  const [draft, setDraft] = useState(() => toDiceDraft(initial));
  const request = useEditorSave(initial.warnings);
  const update = (patch: Partial<DiceDraft>) => setDraft((current) => ({ ...current, ...patch }));

  const save = async () => {
    const saved = await request.send<GameDiceDto>(`/api/games/${gameId}/dice`, "PUT", toDiceInput(draft, slotIds));
    if (!saved) return;
    // Saved ids replace client ones, so the next save updates these skills.
    setDraft(toDiceDraft(saved));
    router.refresh();
  };

  return { draft, update, save, ...request };
}
