"use client";

import { toEditorRows, uniqueKey, type Languages, type IllustrationRow, type SceneTaskRow } from "@/ecosystems/living-chronicles/lib/editor-rows";
import type { EditorSceneDto, ValidationIssueDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useDirty } from "./use-dirty";
import { useEditorSave } from "./use-editor-save";

type SaveSceneResponse = { scene: EditorSceneDto; warnings: ValidationIssueDto[] };

/** Tasks saved without a key get one: checks and decisions refer to it. */
function toTaskRows(tasks: EditorSceneDto["tasks"]): SceneTaskRow[] {
  const taken = tasks.flatMap((task) => task.key ?? []);
  return tasks.map((task) => {
    const key = task.key ?? uniqueKey("task", taken);
    if (!task.key) taken.push(key);
    return { ...task, key, clientId: task.id };
  });
}

const hasText = (value: string) => value.trim().length > 0;

export function useSceneEditForm(gameId: string, scene: EditorSceneDto, onSaved: (scene: EditorSceneDto) => void) {
  const t = useTranslations("bridge");
  const [languages, setLanguages] = useState<Languages>({ ru: hasText(scene.contentRu), en: hasText(scene.contentEn) });
  const [tasks, setTasks] = useState<SceneTaskRow[]>(() => toTaskRows(scene.tasks));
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
  const [hasPersonalEndings, setHasPersonalEndings] = useState(scene.hasPersonalEndings);
  const [hiddenTable, setHiddenTable] = useState(scene.hiddenTable);
  const request = useEditorSave();
  const draft = { languages, tasks, backgroundUrl, illustrations, checks, outcomes, isHazardous, hasPersonalEndings, hiddenTable };
  const { isDirty, markSaved } = useDirty(draft);
  /** The scene text fields are uncontrolled, so typing in them is tracked separately. */
  const [isTouched, setIsTouched] = useState(false);

  /** One language must stay on. */
  const toggleLanguage = (lang: keyof Languages) =>
    setLanguages((current) => {
      const next = { ...current, [lang]: !current[lang] };
      return next.ru || next.en ? next : current;
    });

  /** Ways and the decision group follow the key of their task. */
  const renameTask = (index: number, key: string) => {
    const previous = tasks[index].key;
    setTasks((current) => current.map((task, at) => (at === index ? { ...task, key } : task)));
    if (tasks.some((task, at) => at !== index && task.key === previous)) return;
    const isDecision = !checks.some((check) => check.taskKey === previous);
    setChecks((current) => current.map((check) => (check.taskKey === previous ? { ...check, taskKey: key } : check)));
    if (!isDecision) return;
    setOutcomes((current) => current.map((item) => (item.group === previous ? { ...item, group: key } : item)));
  };

  /** `editsHiddenTable` is false on the standard level, where the stored table is left alone. */
  const fail = (message: string) => {
    request.setError(message);
    return false;
  };
  const save = async (form: HTMLFormElement, editsHiddenTable: boolean): Promise<boolean> => {
    if (!languages.ru && !languages.en) return fail(t("sceneLanguageRequired"));
    const formData = new FormData(form);
    const text = (name: string) => String(formData.get(name) ?? "").trim();
    const contentRu = languages.ru ? text("contentRu") : "";
    const contentEn = languages.en ? text("contentEn") : "";
    if (languages.en && !contentEn) return fail(t("englishSceneIncomplete"));
    if (languages.ru && !contentRu) return fail(t("russianSceneIncomplete"));
    if (new Set(tasks.map((task) => task.key)).size < tasks.length) return fail(t("taskKeyDuplicate"));

    const saved = await request.send<SaveSceneResponse>(`/api/games/${gameId}/scenes/${scene.id}`, "PATCH", {
      type: text("type"),
      titleRu: languages.ru ? text("titleRu") : "",
      titleEn: languages.en ? text("titleEn") : "",
      contentRu,
      contentEn,
      hostOnlyNotes: text("hostOnlyNotes"),
      imageUrl: backgroundUrl.trim(),
      tasks: tasks
        .map((task) => ({
          key: task.key,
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
      hasPersonalEndings,
      hiddenTable: editsHiddenTable ? hiddenTable : undefined,
    });
    if (!saved) return false;
    // Saved ids replace client ones, so the next save updates these rows.
    const next = { checks: toEditorRows(saved.scene.checks), outcomes: toEditorRows(saved.scene.outcomes) };
    setChecks(next.checks);
    setOutcomes(next.outcomes);
    markSaved({ ...draft, ...next });
    setIsTouched(false);
    onSaved(saved.scene);
    return true;
  };

  return {
    languages,
    toggleLanguage,
    tasks,
    setTasks,
    renameTask,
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
    hasPersonalEndings,
    setHasPersonalEndings,
    hiddenTable,
    setHiddenTable,
    save,
    isDirty: isDirty || isTouched,
    markTouched: () => setIsTouched(true),
    ...request,
  };
}
