"use client";

import type { GenerationDraft } from "@/ecosystems/living-chronicles/generation/draft/state";
import { evaluateDraft, pasteAnswer } from "@/ecosystems/living-chronicles/generation/draft/state";
import type { ImportContext } from "@/ecosystems/living-chronicles/generation/import";
import { checkSettingsBlock } from "@/ecosystems/living-chronicles/generation/preflight";
import {
  buildFixPrompt,
  buildSkeletonPrompt,
  buildTextsPrompt,
  getForbiddenWords,
  planTextBatches,
  type TextBatch,
} from "@/ecosystems/living-chronicles/generation/prompt";
import type { GenerationGameData, GenerationParams } from "@/ecosystems/living-chronicles/generation/types";
import { useLocale } from "next-intl";
import { useMemo } from "react";
import { useGenerationDraft } from "./use-generation-draft";
import { useGenerationSettingsSave } from "./use-generation-settings-save";

export type PromptBatch = TextBatch & { isDone: boolean };

export function useGenerationFlow(gameId: string, data: GenerationGameData, initialSettings: GenerationParams) {
  const locale = useLocale() === "en" ? "en" : "ru";
  const { draft, setDraft, reset, forget, isLoaded } = useGenerationDraft(gameId);
  const settings = draft.settings ?? initialSettings;
  const context: ImportContext = useMemo(
    () => ({ params: settings, data, forbiddenWords: getForbiddenWords() }),
    [settings, data],
  );
  const state = useMemo(() => evaluateDraft(draft, context), [draft, context]);

  const settingsProblems = useMemo(() => checkSettingsBlock(data, settings), [data, settings]);
  const isSettingsDirty = (Object.keys(initialSettings) as (keyof GenerationParams)[]).some(
    (name) => JSON.stringify(settings[name]) !== JSON.stringify(initialSettings[name]),
  );
  const settingsSave = useGenerationSettingsSave(gameId, settings);

  const update = (patch: Partial<GenerationDraft>) => setDraft((current) => ({ ...current, ...patch }));

  const changeSettings = (next: GenerationParams) => {
    settingsSave.markChanged();
    update({ settings: next });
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
    settingsProblems,
    isSettingsDirty,
    settingsSave,
    reset,
    forget,
    update,
    changeSettings,
    paste: (raw: string) => setDraft((current) => pasteAnswer(current, raw, context)),
    skeletonPrompt: () => buildSkeletonPrompt(data, settings, locale),
    textsPrompt: (batch: TextBatch) =>
      draft.skeleton ? buildTextsPrompt(data, settings, draft.skeleton, batch, locale) : "",
    fixPrompt: () => buildFixPrompt(state.fixPass, state.fixProblems, settings, locale),
  };
}

export type GenerationFlow = ReturnType<typeof useGenerationFlow>;
