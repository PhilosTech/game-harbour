"use client";

import { HostNotes } from "@/ecosystems/living-chronicles/components/console/host-notes";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { SessionSceneData } from "@/types/session-scene";
import { SceneType } from "@prisma/client";
import { useLocale, useTranslations } from "next-intl";
import { useId, useState } from "react";

/** A scene that is not running: its opening lines, and the whole of it on request. */
export function ScenePreview({ scene }: { scene: SessionSceneData }) {
  const t = useTranslations("session");
  const locale = useLocale();
  const [isOpen, setIsOpen] = useState(false);
  const detailsId = useId();

  const text = pickLocalizedGameText(locale, scene.contentRu, scene.contentEn);
  const tasks = scene.tasks
    .map((task) => ({ id: task.id, text: pickLocalizedGameText(locale, task.textRu, task.textEn) }))
    .filter((task) => task.text);
  const notes = scene.hostOnlyNotes?.trim() ?? "";

  if (!text && !notes && tasks.length === 0) return null;
  if (scene.type === SceneType.NOTE && !text) return <HostNotes notes={notes} />;

  return (
    <div className="space-y-2">
      <div id={detailsId} className="space-y-4">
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
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={detailsId}
        onClick={() => setIsOpen(!isOpen)}
        className="min-h-11 text-sm text-accent underline-offset-4 hover:underline"
      >
        {isOpen ? t("collapseScene") : t("readScene")}
      </button>
    </div>
  );
}
