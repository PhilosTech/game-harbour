"use client";

import { SaveButton } from "@/ecosystems/living-chronicles/components/stages/save-button";
import type { AddOnStory } from "@/ecosystems/living-chronicles/add-ons/check";
import type { GameAddOnsDto } from "@/ecosystems/living-chronicles/add-ons/types";
import type { GenerationGameData, GenerationParams } from "@/ecosystems/living-chronicles/generation/types";
import { useAddOnsEditor } from "@/ecosystems/living-chronicles/hooks/use-add-ons-editor";
import { useUnsavedEntry } from "@/ecosystems/living-chronicles/hooks/use-unsaved";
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
  onSaved: () => void;
};

/** Content of the switched-on add-ons, written for a game that is already saved. */
export function AddOnsPanel({ gameId, saved, story, gameData, params, onSaved }: AddOnsPanelProps) {
  const t = useTranslations("addOns");
  const editor = useAddOnsEditor(gameId, saved, story, gameData, params);
  const save = async () => {
    const ok = await editor.save();
    if (ok) onSaved();
    return ok;
  };
  useUnsavedEntry("addOns", { isDirty: editor.isDirty, canSave: editor.canSave, save });

  return (
    <section className="space-y-4">
      <p className="text-sm text-muted">{t("editor.hint")}</p>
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
      <SaveButton isSaving={editor.status === "saving"} isDisabled={!editor.canSave} onClick={() => void save()} className={primaryButtonClass}>
        {t("editor.save")}
      </SaveButton>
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
