"use client";

import type { AddOnStory } from "@/ecosystems/living-chronicles/add-ons/check";
import { enabledContentAddOns } from "@/ecosystems/living-chronicles/add-ons/content";
import type { GameAddOnsDto } from "@/ecosystems/living-chronicles/add-ons/types";
import type { GenerationGameData, GenerationParams } from "@/ecosystems/living-chronicles/generation/types";
import { useAddOnsEditor } from "@/ecosystems/living-chronicles/hooks/use-add-ons-editor";
import { useTranslations } from "next-intl";
import { AnswerStep } from "../generation/answer-step";
import { CopyPromptButton } from "../generation/copy-prompt-button";
import { ProblemList } from "../generation/problem-list";
import { primaryButtonClass } from "../generation/styles";
import { AddOnContentList } from "./add-on-content-list";

type AddOnsPanelProps = {
  gameId: string;
  saved: GameAddOnsDto;
  story: AddOnStory;
  gameData: GenerationGameData;
  params: GenerationParams;
};

/** Content of the switched-on add-ons, written for a game that is already saved. */
export function AddOnsPanel({ gameId, saved, story, gameData, params }: AddOnsPanelProps) {
  const t = useTranslations("addOns");
  const editor = useAddOnsEditor(gameId, saved, story, gameData, params);
  if (story.scenes.length === 0 || enabledContentAddOns(saved.addOns).length === 0) return null;

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{t("editor.title")}</h2>
        <p className="text-sm text-muted">{t("editor.hint")}</p>
      </div>
      <CopyPromptButton label={t("editor.copyPrompt")} build={editor.prompt} isPrimary />
      <AnswerStep answer={null} onPaste={editor.paste} />
      <ProblemList problems={editor.problems} sceneKeys={[]} />
      {editor.problems.length > 0 ? <CopyPromptButton label={t("editor.copyFix")} build={editor.fixPrompt} /> : null}
      <AddOnContentList
        content={editor.content}
        addOns={saved.addOns}
        languages={{ ru: story.languages.includes("ru"), en: story.languages.includes("en") }}
        onChange={editor.change}
      />
      <button type="button" className={primaryButtonClass} disabled={!editor.canSave} onClick={() => void editor.save()}>
        {editor.status === "saving" ? t("editor.saving") : t("editor.save")}
      </button>
      {editor.status === "failed" ? (
        <p role="alert" className="text-sm text-red-400">
          {t("saveFailed")}
        </p>
      ) : null}
      <p role="status" className="text-sm text-emerald-300">
        {editor.status === "saved" ? t("editor.saved") : ""}
      </p>
    </section>
  );
}
