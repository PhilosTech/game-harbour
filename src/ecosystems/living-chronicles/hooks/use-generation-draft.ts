"use client";

import { emptyDraft, readDraft, type GenerationDraft } from "@/ecosystems/living-chronicles/generation/draft/state";
import { useCallback, useEffect, useState } from "react";

const storageKey = (gameId: string) => `lc:generation-draft:${gameId}`;

/** The draft lives in localStorage so that a reload does not lose pasted answers. */
export function useGenerationDraft(gameId: string) {
  const [draft, setDraft] = useState<GenerationDraft>(emptyDraft);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setDraft(readDraft(window.localStorage.getItem(storageKey(gameId))));
    setIsLoaded(true);
  }, [gameId]);

  useEffect(() => {
    if (!isLoaded) return;
    try {
      window.localStorage.setItem(storageKey(gameId), JSON.stringify(draft));
    } catch (error) {
      // Storage full or blocked: the draft still works until a reload.
      console.warn("Generation draft was not stored", error);
    }
  }, [gameId, draft, isLoaded]);

  const reset = useCallback(() => setDraft(emptyDraft()), []);
  const forget = useCallback(() => window.localStorage.removeItem(storageKey(gameId)), [gameId]);

  return { draft, setDraft, reset, forget, isLoaded };
}
