"use client";

import { ChevronMark } from "@/components/shared/chevron-mark";
import { HostNotes } from "@/ecosystems/living-chronicles/components/console/host-notes";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { SessionSceneData } from "@/types/session-scene";
import { SceneType } from "@prisma/client";
import { useLocale, useTranslations } from "next-intl";
import { useId, useState, type ReactNode } from "react";

type ScenePreviewProps = {
  scene: SessionSceneData;
  /** Set for a scene of a running game: only this line stays until the scene is opened. */
  compactHeading?: ReactNode;
  /** Actions on the opened scene. */
  children?: ReactNode;
};

/** A scene that is not running: its opening lines, and the whole of it on request. */
export function ScenePreview({ scene, compactHeading, children }: ScenePreviewProps) {
  const t = useTranslations("session");
  const locale = useLocale();
  const [isOpen, setIsOpen] = useState(false);
  const detailsId = useId();

  const text = pickLocalizedGameText(locale, scene.contentRu, scene.contentEn);
  const tasks = scene.tasks
    .map((task) => ({ id: task.id, text: pickLocalizedGameText(locale, task.textRu, task.textEn) }))
    .filter((task) => task.text);
  const notes = scene.hostOnlyNotes?.trim() ?? "";

  if (!text && !notes && tasks.length === 0) {
    return (
      <div className="space-y-2 py-2">
        {compactHeading}
        {children}
      </div>
    );
  }
  if (scene.type === SceneType.NOTE && !text) return <HostNotes notes={notes} />;

  const isCompact = compactHeading !== undefined;
  const toggle = (
    <button
      type="button"
      aria-expanded={isOpen}
      aria-controls={detailsId}
      onClick={() => setIsOpen(!isOpen)}
      className={`flex min-h-11 shrink-0 items-center gap-1.5 text-sm ${isCompact ? "text-muted hover:text-accent" : "text-accent"}`}
    >
      {isOpen ? t("collapseScene") : isCompact ? t("openScene") : t("readScene")}
      <ChevronMark />
    </button>
  );

  return (
    <div className={isCompact ? "" : "space-y-2"}>
      {isCompact ? (
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">{compactHeading}</div>
          {toggle}
        </div>
      ) : null}
      <div id={detailsId} hidden={isCompact && !isOpen} className="space-y-4">
        {text ? (
          <p className={`text-base leading-relaxed text-foreground/80 ${isOpen ? "whitespace-pre-wrap" : "line-clamp-3"}`}>
            {text}
          </p>
        ) : null}
        {isOpen && tasks.length > 0 ? (
          <div className="space-y-2">
            <h3 className="font-semibold text-accent">{t("sceneTasks")}</h3>
            <ol className="list-decimal space-y-2 pl-5 text-base leading-relaxed text-foreground/80 marker:text-accent">
              {tasks.map((task) => (
                <li key={task.id} className="whitespace-pre-wrap">
                  {task.text}
                </li>
              ))}
            </ol>
          </div>
        ) : null}
        {isOpen && notes ? (
          <div className="space-y-2">
            <h3 className="font-semibold text-accent">{t("hostOnlyNotes")}</h3>
            <HostNotes notes={notes} />
          </div>
        ) : null}
      </div>
      {isOpen ? <div className={isCompact ? "py-3" : ""}>{children}</div> : null}
      {isCompact ? null : toggle}
    </div>
  );
}
