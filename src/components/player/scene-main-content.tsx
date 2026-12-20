"use client";

import { SceneIllustrationCarousel } from "@/components/player/scene-illustration-carousel";
import type { ActiveSceneState } from "@/types/scene-play-state";
import { useTranslations } from "next-intl";

type SceneMainContentProps = {
  activeScene: ActiveSceneState;
  isOnImage: boolean;
};

export function SceneMainContent({
  activeScene,
  isOnImage,
}: SceneMainContentProps) {
  const t = useTranslations("session");
  const illustrations = activeScene.visibleIllustrations;
  const hasIllustrations = illustrations.length > 0;
  const hasText = activeScene.textVisible && activeScene.text.trim() !== "";
  const showWaitingBeat =
    !hasText && !hasIllustrations && activeScene.visibleTasks.length === 0;

  return (
    <div className="relative z-10 flex min-h-0 flex-1 flex-col">
      {activeScene.sceneOrder ? (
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

        {hasText ? (
          <p
            className={`m-auto whitespace-pre-wrap text-center text-lg leading-relaxed ${
              isOnImage
                ? "rounded-2xl bg-black/45 px-4 py-4 text-white backdrop-blur-sm"
                : "text-foreground"
            }`}
          >
            {activeScene.text}
          </p>
        ) : showWaitingBeat ? (
          <p
            className={`m-auto max-w-sm text-center text-lg leading-relaxed ${
              isOnImage ? "text-white drop-shadow-md" : "text-foreground"
            }`}
          >
            {t("sceneInProgress", { order: activeScene.sceneOrder })}
          </p>
        ) : null}
      </div>
    </div>
  );
}
