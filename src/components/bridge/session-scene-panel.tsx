"use client";

import { ActiveSceneContent } from "@/components/bridge/active-scene-content";
import { ScenePreview } from "@/components/bridge/scene-preview";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { ActiveSceneState } from "@/types/scene-play-state";
import type { HostAction } from "@/session-engine/room-host-action-schema";
import type { SessionSceneData } from "@/types/session-scene";
import { SceneType } from "@prisma/client";
import { useLocale, useTranslations } from "next-intl";

type SessionScenePanelProps = {
  scenes: SessionSceneData[];
  phase: "LOBBY" | "ACTIVE" | "ENDED";
  activeScene: ActiveSceneState | null;
  completedSceneKeys?: string[];
  isBusy: boolean;
  onHostAction: (event: HostAction) => Promise<unknown>;
  /** Needed only in a running game; null = nothing to show to players. */
  buildStartAction?: (scene: SessionSceneData) => HostAction | null;
  /** The alternative scene the group's decision did not open. */
  isSceneClosed?: (scene: SessionSceneData) => boolean;
  /** True when the text players see may be longer than the scene's own. */
  addsText?: (scene: SessionSceneData) => boolean;
};

const SCENES_HINT = {
  LOBBY: "scenesLobbyHint",
  ACTIVE: "scenesActiveHint",
  ENDED: "scenesEndedHint",
} as const;

export function SessionScenePanel({
  scenes,
  phase,
  activeScene,
  completedSceneKeys = [],
  isBusy,
  onHostAction,
  buildStartAction,
  isSceneClosed,
  addsText,
}: SessionScenePanelProps) {
  const t = useTranslations("session");
  const tAddOns = useTranslations("addOns.console");
  const locale = useLocale();

  if (scenes.length === 0) {
    return (
      <section className="rounded-2xl border border-dashed border-border bg-card p-5 text-sm text-muted">
        {t("noScenesInGame")}
      </section>
    );
  }

  const isRunning = phase === "ACTIVE";

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-4">
      <div className="space-y-1">
        <h2 className="font-semibold">{t("scenes")}</h2>
        <p className="text-sm text-muted">{t(SCENES_HINT[phase])}</p>
      </div>

      <ul className="space-y-3">
        {scenes.map((scene) => {
          const title = pickLocalizedGameText(locale, scene.titleRu, scene.titleEn);
          const isNote = scene.type === SceneType.NOTE;
          const isActive = !isNote && activeScene?.sceneKey === scene.sceneKey;
          const isDone = completedSceneKeys.includes(scene.sceneKey);
          const startAction = isRunning && !isNote && !isActive ? buildStartAction?.(scene) : null;
          const status = isActive
            ? t("currentScene")
            : isDone
              ? t("sceneDone")
              : !isNote && isSceneClosed?.(scene)
                ? tAddOns("sceneClosed")
                : null;

          const isCompact = isRunning && !isNote && !isActive;
          const heading = (
            <h3 className={`font-semibold ${isActive ? "text-lg" : "text-base"}`}>
              {t("sceneNumber", { order: scene.order })}
              {title ? `. ${title}` : null}
              <span className="ml-2 text-sm font-normal text-muted">{t(`sceneTypes.${scene.type}`)}</span>
              {status ? (
                <span className={`ml-2 text-sm font-normal ${isActive ? "text-accent" : "text-muted"}`}>{status}</span>
              ) : null}
            </h3>
          );

          return (
            <li
              key={scene.id}
              aria-current={isActive ? "true" : undefined}
              className={`rounded-xl border px-4 ${isActive ? "space-y-4 border-accent bg-accent/5 py-4" : isCompact ? "border-border py-1" : "space-y-1 border-border py-3"}`}
            >
              {isCompact ? null : heading}
              {isActive ? (
                <ActiveSceneContent
                  scene={scene}
                  activeScene={activeScene}
                  hasAddedText={addsText?.(scene) ?? false}
                  isBusy={isBusy}
                  onHostAction={onHostAction}
                />
              ) : (
                <ScenePreview scene={scene} compactHeading={isCompact ? heading : undefined}>
                  {startAction ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void onHostAction(startAction)}
                      className="min-h-11 rounded-xl border border-border px-3 text-sm hover:border-accent disabled:opacity-50"
                    >
                      {isDone ? t("returnToScene") : t("goToScene")}
                    </button>
                  ) : null}
                </ScenePreview>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
