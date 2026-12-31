"use client";

import type { GameSkeleton } from "@/ecosystems/living-chronicles/generation/types";
import { pickText } from "@/ecosystems/living-chronicles/lib/pick-text";
import { useLocale, useTranslations } from "next-intl";
import { cardClass } from "../editor/editor-styles";
import { summaryClass } from "./styles";

export function ReviewDice({ skeleton }: { skeleton: GameSkeleton }) {
  const t = useTranslations("generation.review");
  const locale = useLocale();
  const { skillTags, heroTags, relations } = skeleton;

  return (
    <>
      {skillTags.length || heroTags.length ? (
        <details className={cardClass}>
          <summary className={summaryClass}>{t("skills", { count: skillTags.length })}</summary>
          <p className="text-sm">
            {skillTags.map((skill) => `${pickText(skill.labelRu, skill.labelEn, locale)} (${skill.key})`).join(", ")}
          </p>
          <ul className="space-y-1 text-sm">
            {heroTags.map((hero) => (
              <li key={hero.role}>
                <span className="text-muted">{hero.role}: </span>
                {hero.tags.join(", ")}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      {relations.length ? (
        <details className={cardClass}>
          <summary className={summaryClass}>{t("relations", { count: relations.length })}</summary>
          <ul className="space-y-1 text-sm">
            {relations.map((relation) => (
              <li key={`${relation.roleA}+${relation.roleB}`}>
                <span className="text-muted">
                  {relation.roleA} + {relation.roleB} · {t(`relationKinds.${relation.kind}`)}:{" "}
                </span>
                {pickText(relation.noteRu, relation.noteEn, locale)}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </>
  );
}
