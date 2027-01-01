"use client";

import type { GenerationGameData } from "@/ecosystems/living-chronicles/generation/types";
import { useGenerationFlow } from "@/ecosystems/living-chronicles/hooks/use-generation-flow";
import { useGenerationSave } from "@/ecosystems/living-chronicles/hooks/use-generation-save";
import type { GenerationSettings } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useTranslations } from "next-intl";
import { AddOnToggles } from "../add-ons/add-on-toggles";
import { ValidationIssueList } from "../editor/validation-issue-list";
import { AnswerStep } from "./answer-step";
import { CopyPromptButton } from "./copy-prompt-button";
import { DraftSection } from "./draft-section";
import { ProblemList } from "./problem-list";
import { SettingsStep } from "./settings-step";
import { buttonClass } from "./styles";
import { TextsStep } from "./texts-step";

type GenerationPanelProps = {
  gameId: string;
  gameData: GenerationGameData;
  initialSettings: GenerationSettings;
  existingSceneCount: number;
  existingImageCount: number;
};

export function GenerationPanel({
  gameId,
  gameData,
  initialSettings,
  existingSceneCount,
  existingImageCount,
}: GenerationPanelProps) {
  const t = useTranslations("generation");
  const flow = useGenerationFlow(gameId, gameData, initialSettings);
  const saving = useGenerationSave(flow.forget);
  const { draft, state } = flow;
  if (!flow.isLoaded) return null;

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        <p className="text-sm text-muted">{t("hint")}</p>
      </div>
      <SettingsStep settings={flow.settings} onChange={(settings) => flow.update({ settings })}>
        <AddOnToggles gameId={gameId} saved={gameData.addOns ?? []} />
      </SettingsStep>
      <ValidationIssueList issues={flow.settingsIssues} tone="error" />
      <ProblemList problems={flow.settingsProblems} sceneKeys={[]} />
      <CopyPromptButton
        label={t("copySkeleton")}
        build={flow.skeletonPrompt}
        onCopy={flow.saveSettings}
        isPrimary
        isDisabled={flow.settingsProblems.some((item) => item.severity === "error")}
        disabledHint={t("copyBlocked")}
      />
      <AnswerStep answer={draft.answer} onPaste={flow.paste} />
      <ProblemList problems={state.problems} sceneKeys={draft.skeleton?.scenes.map((scene) => scene.sceneKey) ?? []} />
      {state.fixProblems.length > 0 ? (
        <div className="space-y-2">
          <p className="text-sm text-muted">{t(`fixHint.${state.fixPass}`)}</p>
          <CopyPromptButton label={t("copyFix")} build={flow.fixPrompt} />
        </div>
      ) : null}
      {state.canWriteTexts && !draft.legacy ? (
        <TextsStep batches={flow.batches} buildPrompt={flow.textsPrompt} />
      ) : null}
      <DraftSection
        gameId={gameId}
        flow={flow}
        saving={saving}
        hasExisting={existingSceneCount > 0}
        existingImageCount={existingImageCount}
      />
      {draft.skeleton || draft.legacy || draft.answer || draft.settings ? (
        <button
          type="button"
          onClick={() => window.confirm(t("resetConfirm")) && flow.reset()}
          className={buttonClass}
        >
          {t("reset")}
        </button>
      ) : null}
    </section>
  );
}
