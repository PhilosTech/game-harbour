"use client";

import { SceneIllustrationCarousel } from "@/components/player/scene-illustration-carousel";
import type { MainTextItem } from "@/ecosystems/living-chronicles/components/player/main-text-slot";
import type { ActiveSceneState } from "@/types/scene-play-state";
import { useTranslations } from "next-intl";

type SceneMainContentProps = {
  activeScene: ActiveSceneState | null;
  /** The latest text the host has shown; see useMainTextSlot. */
  mainText: MainTextItem | null;
  hasOpenTasks: boolean;
  isOnImage: boolean;
};

const NARRATION_KICKER_KEYS = {
  transition: "narrationTransition",
  ending: "narrationEnding",
  personal: "narrationPersonal",
  alternative: "narrationAlternative",
} as const;

export function SceneMainContent({
  activeScene,
  mainText,
  hasOpenTasks,
  isOnImage,
}: SceneMainContentProps) {
  const t = useTranslations("session");
  const tStage = useTranslations("playerStage");
  const illustrations = activeScene?.visibleIllustrations ?? [];
  const hasIllustrations = illustrations.length > 0;
  const showWaitingBeat =
    !mainText &&
    !hasIllustrations &&
    !hasOpenTasks;
  const kicker =
    mainText && mainText.kind !== "scene"
      ? tStage(NARRATION_KICKER_KEYS[mainText.kind])
      : null;

  return (
    <div className="relative z-10 flex min-h-0 flex-1 flex-col">
      {activeScene?.sceneOrder ? (
        <p
          className={`shrink-0 px-4 pt-1 text-center text-xs uppercase tracking-wide ${
            isOnImage ? "text-white/70" : "text-muted"
          }`}
        >
          {t("scene")} #{activeScene.sceneOrder}
        </p>
      ) : null}

      {/* Illustrations sit above the text in the same scroll column, so they never cover it. */}
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-4 py-3">
        {hasIllustrations ? (
          <SceneIllustrationCarousel illustrations={illustrations} />
        ) : null}

        {mainText ? (
          <article
            key={mainText.id}
            aria-live="polite"
            className={`m-auto w-full max-w-prose text-center ${
              isOnImage
                ? "rounded-2xl bg-black/45 px-4 py-4 text-white backdrop-blur-sm"
                : "text-foreground"
            }`}
          >
            {kicker ? (
              <p
                className={`mb-2 text-xs font-semibold uppercase tracking-wide ${
                  isOnImage ? "text-white/70" : "text-accent"
                }`}
              >
                {kicker}
              </p>
            ) : null}
            <p className="whitespace-pre-wrap text-lg leading-relaxed">
              {mainText.text}
            </p>
          </article>
        ) : showWaitingBeat ? (
          <p
            className={`m-auto max-w-sm text-center text-lg leading-relaxed ${
              isOnImage ? "text-white drop-shadow-md" : "text-foreground"
            }`}
          >
            {activeScene
              ? t("sceneInProgress", { order: activeScene.sceneOrder })
              : t("gameStartedWaiting")}
          </p>
        ) : null}
      </div>
    </div>
  );
}
