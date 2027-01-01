"use client";

import type { GenerationDraft } from "@/ecosystems/living-chronicles/generation/draft/state";
import { evaluateDraft, pasteAnswer } from "@/ecosystems/living-chronicles/generation/draft/state";
import type { ImportContext } from "@/ecosystems/living-chronicles/generation/import";
import { checkBeforePrompt } from "@/ecosystems/living-chronicles/generation/preflight";
import {
  buildFixPrompt,
  buildSkeletonPrompt,
  buildTextsPrompt,
  getForbiddenWords,
  planTextBatches,
  type TextBatch,
} from "@/ecosystems/living-chronicles/generation/prompt";
import type { GenerationGameData, GenerationParams } from "@/ecosystems/living-chronicles/generation/types";
import type { ValidationIssueDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { sendEditorRequest } from "./editor-request";
import { useGenerationDraft } from "./use-generation-draft";

export type PromptBatch = TextBatch & { isDone: boolean };

export function useGenerationFlow(gameId: string, data: GenerationGameData, initialSettings: GenerationParams) {
  const locale = useLocale() === "en" ? "en" : "ru";
  const router = useRouter();
  const { draft, setDraft, reset, forget, isLoaded } = useGenerationDraft(gameId);
  const [settingsIssues, setSettingsIssues] = useState<ValidationIssueDto[]>([]);
  const settings = draft.settings ?? initialSettings;
  const context: ImportContext = useMemo(
    () => ({ params: settings, data, forbiddenWords: getForbiddenWords() }),
    [settings, data],
  );
  const state = useMemo(() => evaluateDraft(draft, context), [draft, context]);

  const settingsProblems = useMemo(() => checkBeforePrompt(data, settings), [data, settings]);

  const update = (patch: Partial<GenerationDraft>) => setDraft((current) => ({ ...current, ...patch }));

  // Stored with the game: the level picks the scale die in the scene editor.
  const saveSettings = async () => {
    const result = await sendEditorRequest(`/api/games/${gameId}/generation-settings`, "PUT", settings);
    setSettingsIssues(result.ok ? [] : result.issues);
    if (result.ok) router.refresh();
  };

  const batches: PromptBatch[] = draft.skeleton
    ? planTextBatches(draft.skeleton).map((batch) => {
        const sceneKeys = batch.sceneKeys.filter((key) => state.missing.sceneKeys.includes(key));
        const endingKeys = batch.endingKeys.filter((key) => state.missing.endingKeys.includes(key));
        const isDone = sceneKeys.length === 0 && endingKeys.length === 0;
        return isDone ? { ...batch, isDone } : { sceneKeys, endingKeys, isDone };
      })
    : [];

  return {
    draft,
    settings,
    state,
    batches,
    isLoaded,
    settingsIssues,
    settingsProblems,
    reset,
    forget,
    update,
    saveSettings,
    paste: (raw: string) => setDraft((current) => pasteAnswer(current, raw, context)),
    skeletonPrompt: () => buildSkeletonPrompt(data, settings, locale),
    textsPrompt: (batch: TextBatch) =>
      draft.skeleton ? buildTextsPrompt(data, settings, draft.skeleton, batch, locale) : "",
    fixPrompt: () => buildFixPrompt(state.fixPass, state.fixProblems, settings, locale),
  };
}

export type GenerationFlow = ReturnType<typeof useGenerationFlow>;
