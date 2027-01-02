"use client";

import { SceneType } from "@prisma/client";
import { useTranslations } from "next-intl";
import { buildSceneStartedAction } from "@/ecosystems/living-chronicles/lib/console/console-actions";
import { computeNowSteps, countDoneTasks } from "@/ecosystems/living-chronicles/lib/console/console-steps";
import { listEchoes } from "@/session-engine/room-add-ons";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { SessionSceneData } from "@/types/session-scene";
import { AddOnsStatus } from "./add-ons-status";
import { AbsentHeroesNote } from "./absent-heroes-note";
import { useHostConsole } from "./console-context";
import { ConsolePanel } from "./console-panel";
import { primaryButtonClass } from "./console-styles";
import { HiddenEventCard } from "./hidden-event-card";
import { NowStepAction } from "./now-step-action";
import { PlayersSeeLine } from "./players-see-line";
import { TwistCard } from "./twist-card";

export function NowCard() {
  const t = useTranslations("hostConsole.now");
  const { room, scenes, scene, locale, run, isBusy, skippedGroups } = useHostConsole();

  const titleOf = (target: SessionSceneData) => pickLocalizedGameText(locale, target.titleRu, target.titleEn);
  const startScene = (target: SessionSceneData) => {
    const action = buildSceneStartedAction(target, locale, listEchoes(room, target.sceneKey));
    if (action) void run(action);
  };

  if (!scene) {
    const first = scenes.find((item) => item.type !== SceneType.NOTE && !room.completedSceneKeys.includes(item.sceneKey));
    return (
      <ConsolePanel id="console-now" title={t("title")}>
        <p className="text-sm text-muted">{t("noScene")}</p>
        <AbsentHeroesNote />
        {first ? (
          <button type="button" className={primaryButtonClass} disabled={isBusy} onClick={() => startScene(first)}>
            {t("startScene", { order: first.order })}
            {titleOf(first) ? `. ${titleOf(first)}` : null}
          </button>
        ) : null}
        <PlayersSeeLine />
      </ConsolePanel>
    );
  }

  const steps = computeNowSteps(scene, room, skippedGroups);
  const title = titleOf(scene.scene);
  const progress = countDoneTasks(scene, skippedGroups);
  const nextId = steps.find((step) => !step.done)?.id;

  return (
    <ConsolePanel id="console-now" title={t("title")}>
      <p className="text-lg font-semibold">
        {t("currentScene", { order: scene.scene.order })}
        {title ? `. ${title}` : null}
      </p>
      <ol className="space-y-2">
        {steps.map((step, index) => {
          const isNext = step.id === nextId;
          return (
            <li
              key={step.id}
              aria-current={isNext ? "step" : undefined}
              className={`flex flex-wrap min-h-[3.75rem] items-center gap-2 rounded-xl border px-3 py-2 text-sm ${
                isNext ? "border-accent bg-accent/10" : "border-border"
              }`}
            >
              <span aria-hidden className={step.done ? "text-emerald-300" : "text-muted"}>
                {step.done ? "✓" : index + 1}
              </span>
              <span className={`min-w-0 flex-1 ${step.done ? "text-muted" : ""}`}>
                {step.id === "tasks"
                  ? t("steps.tasks", progress)
                  : t(step.id === "next" && !scene.nextScene ? "lastScene" : `steps.${step.id}`)}
                {step.done ? <span className="sr-only"> ({t("done")})</span> : null}
              </span>
              <NowStepAction stepId={step.id} isNext={isNext} onStartScene={startScene} />
            </li>
          );
        })}
      </ol>
      <TwistCard sceneKey={scene.scene.sceneKey} />
      <HiddenEventCard sceneKey={scene.scene.sceneKey} />
      <AddOnsStatus />
      <PlayersSeeLine />
    </ConsolePanel>
  );
}
