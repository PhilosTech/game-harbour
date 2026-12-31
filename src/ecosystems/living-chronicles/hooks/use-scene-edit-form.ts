"use client";

import { toEditorRows, type Languages, type IllustrationRow, type SceneTaskRow } from "@/ecosystems/living-chronicles/lib/editor-rows";
import type { EditorSceneDto, ValidationIssueDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useEditorSave } from "./use-editor-save";

type SaveSceneResponse = { scene: EditorSceneDto; warnings: ValidationIssueDto[] };

const hasText = (value: string) => value.trim().length > 0;

export function useSceneEditForm(gameId: string, scene: EditorSceneDto, onSaved: (scene: EditorSceneDto) => void) {
  const t = useTranslations("bridge");
  const [languages, setLanguages] = useState<Languages>({ ru: hasText(scene.contentRu), en: hasText(scene.contentEn) });
  const [tasks, setTasks] = useState<SceneTaskRow[]>(() =>
    scene.tasks.map((task) => ({ ...task, clientId: task.id })),
  );
  const [backgroundUrl, setBackgroundUrl] = useState(scene.imageUrl ?? "");
  const [illustrations, setIllustrations] = useState<IllustrationRow[]>(() =>
    scene.illustrations.map(({ id, imageUrl, labelRu, labelEn }) => ({
      clientId: id,
      imageUrl: imageUrl ?? "",
      labelRu,
      labelEn,
    })),
  );
  const [checks, setChecks] = useState(() => toEditorRows(scene.checks));
  const [outcomes, setOutcomes] = useState(() => toEditorRows(scene.outcomes));
  const [isHazardous, setIsHazardous] = useState(scene.isHazardous);
  const [hiddenTable, setHiddenTable] = useState(scene.hiddenTable);
  const request = useEditorSave();

  /** One language must stay on. */
  const toggleLanguage = (lang: keyof Languages) =>
    setLanguages((current) => {
      const next = { ...current, [lang]: !current[lang] };
      return next.ru || next.en ? next : current;
    });

  /** `editsHiddenTable` is false on the standard level, where the stored table is left alone. */
  const save = async (form: HTMLFormElement, editsHiddenTable: boolean) => {
    if (!languages.ru && !languages.en) return request.setError(t("sceneLanguageRequired"));
    const formData = new FormData(form);
    const text = (name: string) => String(formData.get(name) ?? "").trim();
    const contentRu = languages.ru ? text("contentRu") : "";
    const contentEn = languages.en ? text("contentEn") : "";
    if (languages.en && !contentEn) return request.setError(t("englishSceneIncomplete"));
    if (languages.ru && !contentRu) return request.setError(t("russianSceneIncomplete"));

    const saved = await request.send<SaveSceneResponse>(`/api/games/${gameId}/scenes/${scene.id}`, "PATCH", {
      type: text("type"),
      contentRu,
      contentEn,
      hostOnlyNotes: text("hostOnlyNotes"),
      imageUrl: backgroundUrl.trim(),
      tasks: tasks
        .map((task) => ({
          textRu: languages.ru ? task.textRu.trim() : "",
          textEn: languages.en ? task.textEn.trim() : "",
          heroSlotId: task.heroSlotId,
        }))
        .filter((task) => task.textRu || task.textEn),
      illustrations: illustrations
        .filter((item) => item.imageUrl.trim() || item.labelRu || item.labelEn)
        .map((item) => ({ imageUrl: item.imageUrl.trim(), labelRu: item.labelRu, labelEn: item.labelEn })),
      checks,
      outcomes,
      isHazardous,
      hiddenTable: editsHiddenTable ? hiddenTable : undefined,
    });
    if (!saved) return;
    // Saved ids replace client ones, so the next save updates these rows.
    setChecks(toEditorRows(saved.scene.checks));
    setOutcomes(toEditorRows(saved.scene.outcomes));
    onSaved(saved.scene);
  };

  return {
    languages,
    toggleLanguage,
    tasks,
    setTasks,
    backgroundUrl,
    setBackgroundUrl,
    illustrations,
    setIllustrations,
    checks,
    setChecks,
    outcomes,
    setOutcomes,
    isHazardous,
    setIsHazardous,
    hiddenTable,
    setHiddenTable,
    save,
    ...request,
  };
}
