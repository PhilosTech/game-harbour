"use client";

import type { GameSkeleton, GameTexts } from "@/ecosystems/living-chronicles/generation/types";
import { pickText } from "@/ecosystems/living-chronicles/lib/pick-text";
import { useLocale, useTranslations } from "next-intl";
import { cardClass } from "../editor/editor-styles";
import { summaryClass } from "./styles";

type ReviewStateProps = { skeleton: GameSkeleton; texts: GameTexts };

export function ReviewState({ skeleton, texts }: ReviewStateProps) {
  const t = useTranslations("generation.review");
  const te = useTranslations("gameEditor");
  const locale = useLocale();

  return (
    <>
      <details className={cardClass}>
        <summary className={summaryClass}>{t("variables", { count: skeleton.variables.length })}</summary>
        <ul className="space-y-1 text-sm">
          {skeleton.variables.map((variable) => (
            <li key={variable.key}>
              {pickText(variable.labelRu, variable.labelEn, locale)} <code className="text-muted">{variable.key}</code>
              {" · "}
              {te(`variableKinds.${variable.kind}`)}
              {variable.kind === "COUNTER" ? ` ${variable.min}..${variable.max}` : ""}
              {variable.options ? ` (${variable.options.map((option) => option.key).join(", ")})` : ""}
              {" · "}
              {t("initial", { value: String(variable.initial) })}
              {variable.visibleToPlayers ? "" : ` · ${t("hidden")}`}
            </li>
          ))}
        </ul>
      </details>
      <details className={cardClass}>
        <summary className={summaryClass}>{t("endings", { count: skeleton.endings.length })}</summary>
        <ul className="space-y-3 text-sm">
          {skeleton.endings.map((ending) => {
            const written = texts.endings.find((item) => item.key === ending.key);
            const conditions = ending.conditions.map(
              (item) => `${item.variableKey} ${te(`operators.${item.op}`)} ${item.value}`,
            );
            return (
              <li key={ending.key} className="space-y-1">
                <p className="font-medium">
                  {pickText(ending.titleRu, ending.titleEn, locale)} <code className="text-muted">{ending.key}</code>
                </p>
                <p className="text-muted">{ending.isFallback ? te("isFallback") : conditions.join(", ")}</p>
                {written ? (
                  <p className="whitespace-pre-line">{pickText(written.epilogueRu, written.epilogueEn, locale)}</p>
                ) : null}
              </li>
            );
          })}
        </ul>
      </details>
    </>
  );
}
