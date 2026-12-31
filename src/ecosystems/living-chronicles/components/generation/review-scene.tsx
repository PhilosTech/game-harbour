"use client";

import type { SceneTexts, SkeletonScene } from "@/ecosystems/living-chronicles/generation/types";
import { pickText } from "@/ecosystems/living-chronicles/lib/pick-text";
import { useLocale, useTranslations } from "next-intl";
import { cardClass } from "../editor/editor-styles";
import { sceneAnchor } from "./problem-list";

type ReviewSceneProps = { scene: SkeletonScene; written: SceneTexts | undefined };

export function ReviewScene({ scene, written }: ReviewSceneProps) {
  const t = useTranslations("generation.review");
  const tb = useTranslations("bridge");
  const locale = useLocale();

  return (
    <li id={sceneAnchor(scene.sceneKey)} className={`${cardClass} scroll-mt-20 text-sm`}>
      <p className="font-medium">
        <code>{scene.sceneKey}</code> · {tb(`sceneTypes.${scene.type}`)}
      </p>
      <p className="text-muted">{pickText(scene.summaryRu, scene.summaryEn, locale)}</p>
      {written ? (
        <p className="whitespace-pre-line">{pickText(written.contentRu, written.contentEn, locale)}</p>
      ) : (
        <p className="text-amber-200">{t("textsMissing")}</p>
      )}
      <ul className="space-y-1">
        {scene.checks.map((check) => (
          <li key={check.group}>
            {t("check", { group: check.group, mode: check.mode, die: check.die })}
            {[check.trait, check.dc && `DC ${check.dc}`, check.role].filter(Boolean).map((part) => ` · ${part}`)}
          </li>
        ))}
      </ul>
      <ul className="list-disc space-y-1 pl-5">
        {scene.outcomes.map((outcome) => {
          const effects = outcome.effects.map((effect) =>
            effect.op === "add"
              ? `${effect.variableKey} ${effect.value > 0 ? "+" : ""}${effect.value}`
              : `${effect.variableKey} = ${effect.value}`,
          );
          const transition = written?.outcomes.find((item) => item.key === outcome.key);
          return (
            <li key={outcome.key}>
              {pickText(outcome.labelRu, outcome.labelEn, locale)}
              <span className="text-muted">
                {" "}
                ({outcome.group}) {effects.join(", ") || t("noEffects")}
              </span>
              {transition ? <p>{pickText(transition.textRu, transition.textEn, locale)}</p> : null}
            </li>
          );
        })}
      </ul>
      {written?.tasks.length ? (
        <ul className="space-y-1">
          {written.tasks.map((task, index) => (
            <li key={index}>
              <span className="text-muted">{task.role ?? t("group")}: </span>
              {pickText(task.textRu, task.textEn, locale)}
            </li>
          ))}
        </ul>
      ) : null}
      {scene.illustrations.length ? (
        <p className="text-muted">
          {t("pictures")}: {scene.illustrations.map((item) => pickText(item.labelRu, item.labelEn, locale)).join(", ")}
        </p>
      ) : null}
    </li>
  );
}
