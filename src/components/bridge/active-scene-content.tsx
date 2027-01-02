"use client";

import { ChevronMark } from "@/components/shared/chevron-mark";
import { IllustrationToggleRow } from "@/components/bridge/illustration-toggle-row";
import { HostNotes } from "@/ecosystems/living-chronicles/components/console/host-notes";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { HostAction } from "@/session-engine/room-host-action-schema";
import type { ActiveSceneState } from "@/types/scene-play-state";
import type { SessionSceneData } from "@/types/session-scene";
import { useLocale, useTranslations } from "next-intl";

type ActiveSceneContentProps = {
  scene: SessionSceneData;
  activeScene: ActiveSceneState;
  /** The text players see may be longer than the scene's own. */
  hasAddedText: boolean;
  isBusy: boolean;
  onHostAction: (event: HostAction) => Promise<unknown>;
};

const headingClass = "font-semibold text-accent";

/** The running scene in the order the host needs it: what to know, what to read aloud, what to show. */
export function ActiveSceneContent({ scene, activeScene, hasAddedText, isBusy, onHostAction }: ActiveSceneContentProps) {
  const t = useTranslations("session");
  const locale = useLocale();
  const text = hasAddedText ? activeScene.text : pickLocalizedGameText(locale, scene.contentRu, scene.contentEn);

  return (
    <div className="space-y-5">
      {scene.hostOnlyNotes ? (
        <details open className="rounded-xl bg-background/40 px-4 py-2">
          <summary className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 ${headingClass}`}>
            {t("notesFirst")}
            <ChevronMark />
          </summary>
          <div className="pb-2">
            <HostNotes notes={scene.hostOnlyNotes} />
          </div>
        </details>
      ) : null}

      {text.trim() ? (
        <div className="space-y-2">
          <h3 className={headingClass}>{t("readAloud")}</h3>
          <p className="max-w-[70ch] whitespace-pre-wrap text-base leading-relaxed">{text}</p>
        </div>
      ) : null}

      {scene.illustrations.length > 0 ? (
        <div className="space-y-2">
          <h3 className={headingClass}>{t("scenePictures")}</h3>
          <ul className="space-y-2">
            {scene.illustrations.map((illustration, index) => (
              <IllustrationToggleRow
                key={illustration.id}
                illustration={illustration}
                isVisible={activeScene.visibleIllustrations.some((item) => item.id === illustration.id)}
                isBusy={isBusy}
                onToggle={(visible) => {
                  if (!illustration.imageUrl) return;
                  void onHostAction({
                    type: "scene_illustration_visibility",
                    illustrationId: illustration.id,
                    imageUrl: illustration.imageUrl,
                    visible,
                  });
                }}
                showLabel={t("showIllustration")}
                hideLabel={t("hideIllustration")}
                illustrationLabel={
                  pickLocalizedGameText(locale, illustration.labelRu, illustration.labelEn) ||
                  t("illustrationNumber", { number: index + 1 })
                }
                emptyLabel={t("illustrationEmpty")}
              />
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
