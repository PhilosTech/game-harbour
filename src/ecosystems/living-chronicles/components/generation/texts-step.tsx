"use client";

import type { PromptBatch } from "@/ecosystems/living-chronicles/hooks/use-generation-flow";
import type { TextBatch } from "@/ecosystems/living-chronicles/generation/prompt";
import { useTranslations } from "next-intl";
import { CopyPromptButton } from "./copy-prompt-button";

type TextsStepProps = {
  batches: PromptBatch[];
  buildPrompt: (batch: TextBatch) => string;
};

export function TextsStep({ batches, buildPrompt }: TextsStepProps) {
  const t = useTranslations("generation.texts");

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium">{t("title")}</h3>
      <p className="text-xs text-muted">{t("hint")}</p>
      <ul className="space-y-2">
        {batches.map((batch, index) => {
          const scenes = batch.sceneKeys.join(", ");
          const items = [scenes, batch.endingKeys.length ? t("endings") : ""].filter(Boolean).join(" + ");
          return (
            <li key={index} className="flex flex-wrap items-center gap-3">
              {batch.isDone ? (
                <p className="text-sm text-emerald-300">{t("done", { number: index + 1, items })}</p>
              ) : (
                <CopyPromptButton label={t("copy", { number: index + 1, items })} build={() => buildPrompt(batch)} />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
