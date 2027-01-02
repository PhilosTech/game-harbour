"use client";

import { BusyLabel } from "@/components/shared/busy-label";
import type { EditorSceneDto, SceneEditorContext } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useUnsaved } from "@/ecosystems/living-chronicles/hooks/use-unsaved";
import { countSceneImages } from "@/ecosystems/living-chronicles/lib/editor-rows";
import { useConfirm } from "@/hooks/use-confirm";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { SceneEditForm } from "./scene-edit-form";

type SceneCardProps = {
  gameId: string;
  scene: EditorSceneDto;
  context: SceneEditorContext;
  onUpdated: (scene: EditorSceneDto) => void;
  onDeleted: (sceneId: string) => void;
};

export function SceneCard({ gameId, scene, context, onUpdated, onDeleted }: SceneCardProps) {
  const t = useTranslations("bridge");
  const tp = useTranslations("generation.problems");
  const { guard } = useUnsaved();
  const locale = useLocale();
  const confirm = useConfirm();
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const title = pickLocalizedGameText(locale, scene.titleRu, scene.titleEn);

  const deleteScene = async () => {
    const imageCount = countSceneImages(scene);
    if (imageCount > 0) {
      const text = t("deleteSceneImagesConfirm", { count: imageCount });
      if (!(await confirm({ text, confirmLabel: t("delete"), isDanger: true }))) return;
    }
    setIsDeleting(true);
    setError(null);
    try {
      const response = await fetch(`/api/games/${gameId}/scenes/${scene.id}`, { method: "DELETE" });
      if (response.ok) {
        // Stays busy: the refreshed page no longer has this card.
        onDeleted(scene.id);
        return;
      }
      const data = (await response.json()) as { code?: string; error?: string };
      setError(data.code ? t(`gameErrors.${data.code}`) : (data.error ?? t("deleteFailed")));
    } catch {
      setError(t("deleteFailed"));
    }
    setIsDeleting(false);
  };

  return (
    <li className="rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-xs text-muted">
            #{scene.order} · {scene.sceneKey} · {t(`sceneTypes.${scene.type}`)}
          </p>
          {title ? <p className="font-semibold">{title}</p> : null}
          <p className="line-clamp-2 text-sm">{pickLocalizedGameText(locale, scene.contentRu, scene.contentEn)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => (isOpen ? guard(() => setIsOpen(false), `scenes:${scene.id}`) : setIsOpen(true))}
            className="min-h-11 rounded-xl border border-border px-4 text-sm hover:border-accent"
          >
            {isOpen ? t("collapse") : t("edit")}
          </button>
          <button
            type="button"
            onClick={deleteScene}
            disabled={isDeleting}
            className="min-h-11 rounded-xl border border-red-900/50 px-4 text-sm text-red-300 hover:border-red-500 disabled:opacity-60"
          >
            <BusyLabel isBusy={isDeleting}>{t("delete")}</BusyLabel>
          </button>
        </div>
      </div>
      {scene.lostRoles.length > 0 ? (
        <p className="mt-3 text-sm text-red-300">{tp("scene_lost_roles", { roles: scene.lostRoles.join(", ") })}</p>
      ) : null}
      {error ? (
        <p className="mt-3 text-sm text-red-400" role="alert">
          {error}
        </p>
      ) : null}
      {isOpen ? <SceneEditForm gameId={gameId} scene={scene} context={context} onSaved={onUpdated} /> : null}
    </li>
  );
}
