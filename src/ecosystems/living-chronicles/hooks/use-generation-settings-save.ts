"use client";

import type { GenerationParams } from "@/ecosystems/living-chronicles/generation/types";
import type { ValidationIssueDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { sendEditorRequest } from "./editor-request";

/** Stored with the game: the level picks the scale die in the scene editor. */
export function useGenerationSettingsSave(gameId: string, settings: GenerationParams) {
  const t = useTranslations("gameEditor");
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [issues, setIssues] = useState<ValidationIssueDto[]>([]);

  const save = async () => {
    setIsSaving(true);
    const result = await sendEditorRequest(`/api/games/${gameId}/generation-settings`, "PUT", settings);
    setIsSaving(false);
    setIsSaved(result.ok);
    setIssues(result.ok ? [] : result.issues);
    setError(result.ok || result.issues.length > 0 ? null : t("errors.SAVE_FAILED"));
    if (result.ok) router.refresh();
  };

  return { save, isSaving, isSaved, error, issues, markChanged: () => setIsSaved(false) };
}
