"use client";

import type { SectionId } from "@/ecosystems/living-chronicles/game-check/sections";
import type { GenerationFlow } from "@/ecosystems/living-chronicles/hooks/use-generation-flow";
import { useGenerationSave } from "@/ecosystems/living-chronicles/hooks/use-generation-save";
import { countSceneImages } from "@/ecosystems/living-chronicles/lib/editor-rows";
import type { EditorGame } from "@/ecosystems/living-chronicles/types/editor-game";
import { useConfirm } from "@/hooks/use-confirm";
import { useTranslations } from "next-intl";
import { SectionLinks } from "../stages/section-links";
import { AnswerStep } from "./answer-step";
import { CopyPromptButton } from "./copy-prompt-button";
import { DraftSection } from "./draft-section";
import { ProblemList } from "./problem-list";
import { buttonClass } from "./styles";
import { TextsStep } from "./texts-step";

type GenerationPanelProps = {
  game: EditorGame;
  flow: GenerationFlow;
  /** Blocks with errors that no AI answer could satisfy. */
  blockers: SectionId[];
  onOpen: (id: SectionId) => void;
  /** Offered only while the game has no scenes. */
  onSkip?: () => void;
};

export function GenerationPanel({ game, flow, blockers, onOpen, onSkip }: GenerationPanelProps) {
  const t = useTranslations("generation");
  const confirm = useConfirm();
  const saving = useGenerationSave(flow.forget);
  const { draft, state } = flow;
  if (!flow.isLoaded) return null;

  const resetDraft = async () => {
    if (await confirm({ text: t("resetConfirm"), confirmLabel: t("reset"), isDanger: true })) flow.reset();
  };

  return (
    <section className="space-y-4">
      <p className="text-sm text-muted">{t("hint")}</p>
      <CopyPromptButton
        label={t("copySkeleton")}
        build={flow.skeletonPrompt}
        onCopy={() => {
          // A draft kept by the browser may be newer than the saved settings.
          if (flow.isSettingsDirty) void flow.settingsSave.save();
        }}
        isPrimary
        isDisabled={blockers.length > 0}
      />
      <SectionLinks text={t("copyBlocked")} sections={blockers} onOpen={onOpen} />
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
        gameId={game.id}
        flow={flow}
        saving={saving}
        hasExisting={game.scenes.length > 0}
        existingImageCount={game.scenes.reduce((sum, scene) => sum + countSceneImages(scene), 0)}
      />
      {draft.skeleton || draft.legacy || draft.answer || draft.settings ? (
        <button
          type="button"
          onClick={resetDraft}
          className={buttonClass}
        >
          {t("reset")}
        </button>
      ) : null}
      {onSkip ? (
        <div className="space-y-2 border-t border-border pt-4">
          <p className="text-sm text-muted">{t("skipHint")}</p>
          <button type="button" onClick={onSkip} className={buttonClass}>
            {t("skip")}
          </button>
        </div>
      ) : null}
    </section>
  );
}
