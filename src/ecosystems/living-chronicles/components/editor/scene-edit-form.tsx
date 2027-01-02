"use client";

import { SaveButton } from "@/ecosystems/living-chronicles/components/stages/save-button";
import { ImageUploadField } from "@/components/bridge/image-upload-field";
import { useSceneEditForm } from "@/ecosystems/living-chronicles/hooks/use-scene-edit-form";
import { useUnsavedEntry } from "@/ecosystems/living-chronicles/hooks/use-unsaved";
import type { EditorSceneDto, SceneEditorContext } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { SceneType } from "@prisma/client";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import { inputClass, textareaClass } from "./editor-styles";
import { SaveFeedback } from "./save-feedback";
import { SceneChecksEditor } from "./scene-checks-editor";
import { SceneContentFields } from "./scene-content-fields";
import { SceneDiceFields } from "./scene-dice-fields";
import { SceneIllustrationsEditor } from "./scene-illustrations-editor";
import { SceneOutcomesEditor } from "./scene-outcomes-editor";
import { SceneTasksEditor } from "./scene-tasks-editor";
import { ToggleField } from "./toggle-field";

type SceneEditFormProps = {
  gameId: string;
  scene: EditorSceneDto;
  context: SceneEditorContext;
  onSaved: (scene: EditorSceneDto) => void;
};

export function SceneEditForm({ gameId, scene, context, onSaved }: SceneEditFormProps) {
  const t = useTranslations("bridge");
  const form = useSceneEditForm(gameId, scene, onSaved);
  const decisionKeys = form.tasks
    .map((task) => task.key)
    .filter((key) => form.outcomes.some((outcome) => outcome.group === key));

  const element = useRef<HTMLFormElement>(null);
  const save = async () => (element.current ? form.save(element.current, context.level === "EXTENDED") : false);
  useUnsavedEntry(`scenes:${scene.id}`, { isDirty: form.isDirty, canSave: true, save });

  return (
    <form
      ref={element}
      onInput={form.markTouched}
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
      className="mt-4 space-y-4 border-t border-border pt-4"
    >
      <label className="block space-y-2">
        <span className="text-sm text-muted">{t("sceneType")}</span>
        <select name="type" defaultValue={scene.type} className={inputClass}>
          <option value={SceneType.STORY}>{t("sceneTypes.STORY")}</option>
          <option value={SceneType.CHECK}>{t("sceneTypes.CHECK")}</option>
        </select>
      </label>
      <SceneContentFields
        languages={form.languages}
        onToggle={form.toggleLanguage}
        contentRu={scene.contentRu}
        contentEn={scene.contentEn}
      />
      <label className="block space-y-2">
        <span className="text-sm text-muted">{t("hostOnlyNotes")}</span>
        <textarea name="hostOnlyNotes" defaultValue={scene.hostOnlyNotes ?? ""} rows={4} className={textareaClass} />
      </label>
      <ImageUploadField
        gameId={gameId}
        sceneId={scene.id}
        kind="background"
        title={t("sceneBackground")}
        hint={t("sceneBackgroundHint")}
        value={form.backgroundUrl}
        onChange={form.setBackgroundUrl}
      />
      <SceneIllustrationsEditor
        gameId={gameId}
        sceneId={scene.id}
        illustrations={form.illustrations}
        onChange={form.setIllustrations}
      />
      <SceneTasksEditor
        tasks={form.tasks}
        heroSlots={context.heroSlots}
        languages={form.languages}
        onChange={form.setTasks}
        onRename={form.renameTask}
      />
      <SceneDiceFields
        isHazardous={form.isHazardous}
        hiddenTable={form.hiddenTable}
        context={context}
        languages={form.languages}
        onHazardChange={form.setIsHazardous}
        onTableChange={form.setHiddenTable}
      />
      <SceneChecksEditor
        checks={form.checks}
        context={context}
        tasks={form.tasks}
        languages={form.languages}
        decisionKeys={decisionKeys}
        onChange={form.setChecks}
      />
      <ToggleField
        label={t("personalEndings")}
        hint={t("personalEndingsHint")}
        isChecked={form.hasPersonalEndings}
        onChange={form.setHasPersonalEndings}
      />
      <SceneOutcomesEditor
        outcomes={form.outcomes}
        checks={form.checks}
        tasks={form.tasks}
        variables={context.variables}
        languages={form.languages}
        onChange={form.setOutcomes}
      />
      <SaveButton
        isSaving={form.isSaving}
        className="inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-5 text-sm font-semibold text-background disabled:opacity-60"
      >
        {t("saveScene")}
      </SaveButton>
      <SaveFeedback error={form.error} issues={form.issues} warnings={form.warnings} isSaved={form.isSaved} />
    </form>
  );
}
