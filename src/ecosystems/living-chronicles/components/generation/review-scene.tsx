"use client";

import type { Effect } from "@/ecosystems/living-chronicles/game-state";
import type { SceneTexts, SkeletonScene } from "@/ecosystems/living-chronicles/generation/types";
import { pickText } from "@/ecosystems/living-chronicles/lib/pick-text";
import { useLocale, useTranslations } from "next-intl";
import { cardClass } from "../editor/editor-styles";
import { sceneAnchor } from "./problem-list";

const effectText = (effect: Effect) =>
  effect.op === "add"
    ? `${effect.variableKey} ${effect.value > 0 ? "+" : ""}${effect.value}`
    : `${effect.variableKey} = ${effect.value}`;

type ReviewSceneProps = { scene: SkeletonScene; written: SceneTexts | undefined };

export function ReviewScene({ scene, written }: ReviewSceneProps) {
  const t = useTranslations("generation.review");
  const tb = useTranslations("bridge");
  const locale = useLocale();
  const title = pickText(scene.titleRu, scene.titleEn, locale);

  return (
    <li id={sceneAnchor(scene.sceneKey)} className={`${cardClass} scroll-mt-20 text-sm`}>
      <p className="font-medium">
        {title ? `${title} · ` : null}
        <code>{scene.sceneKey}</code> · {tb(`sceneTypes.${scene.type}`)}
        {scene.isHazardous ? <span className="text-amber-200"> · {t("hazardous")}</span> : null}
        {scene.hasPersonalEndings ? <span className="text-accent"> · {t("personalEndings")}</span> : null}
      </p>
      <p className="text-muted">{pickText(scene.summaryRu, scene.summaryEn, locale)}</p>
      {written ? (
        <p className="whitespace-pre-line">{pickText(written.contentRu, written.contentEn, locale)}</p>
      ) : (
        <p className="text-amber-200">{t("textsMissing")}</p>
      )}
      <ul className="space-y-1">
        {scene.tasks.map((task) => {
          const text = written?.tasks.find((item) => item.key === task.key);
          return (
            <li key={task.key}>
              <span className="text-muted">
                {task.key} · {task.role ?? t("group")}:{" "}
              </span>
              {text ? pickText(text.textRu, text.textEn, locale) : null}
            </li>
          );
        })}
      </ul>
      <ul className="space-y-1">
        {scene.checks.map((check) => (
          <li key={check.group}>
            {pickText(check.labelRu, check.labelEn, locale)} ({check.task}) · {t("check", { group: check.group, mode: check.mode, die: check.die })}
            {[
              check.trait,
              check.dc && `DC ${check.dc}`,
              check.requiredTag && t("requiredTag", { key: check.requiredTag }),
              check.favoredRole && t("favoredRole", { key: check.favoredRole }),
            ]
              .filter(Boolean)
              .map((part) => ` · ${part}`)}
          </li>
        ))}
      </ul>
      {scene.hiddenTable.length ? (
        <div>
          <p className="text-muted">{t("hiddenTable")}</p>
          <ul className="space-y-1">
            {scene.hiddenTable.map((row) => (
              <li key={row.min}>
                <span className="text-muted">
                  {row.min}-{row.max}
                  {row.effects.map((effect) => ` · ${effectText(effect)}`)}:{" "}
                </span>
                {pickText(row.textRu, row.textEn, locale)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <ul className="list-disc space-y-1 pl-5">
        {scene.outcomes.map((outcome) => {
          const effects = outcome.effects.map(effectText);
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
      {scene.illustrations.length ? (
        <p className="text-muted">
          {t("pictures")}: {scene.illustrations.map((item) => pickText(item.labelRu, item.labelEn, locale)).join(", ")}
        </p>
      ) : null}
    </li>
  );
}
