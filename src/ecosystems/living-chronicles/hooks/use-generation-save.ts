"use client";

import type { ImportProblem } from "@/ecosystems/living-chronicles/generation/types";
import type { ValidationIssueDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useState } from "react";

export type SaveError = { code: string; problems: ImportProblem[]; issues: ValidationIssueDto[] };

/** Reloads the page after a save: the other editors keep their own copy of the game. */
export function useGenerationSave(forget: () => void) {
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<SaveError | null>(null);

  const save = async (url: string, body: unknown) => {
    setIsSaving(true);
    setError(null);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (response.ok) {
        forget();
        window.location.hash = "scenes";
        window.location.reload();
        return;
      }
      const data = (await response.json().catch(() => ({}))) as Partial<SaveError>;
      setError({ code: data.code ?? "SAVE_FAILED", problems: data.problems ?? [], issues: data.issues ?? [] });
    } catch (cause) {
      console.error(cause);
      setError({ code: "SAVE_FAILED", problems: [], issues: [] });
    }
    setIsSaving(false);
  };

  return { save, isSaving, error };
}
