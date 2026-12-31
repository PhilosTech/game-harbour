"use client";

import type { ImportedScene } from "@/lib/ai-scene-import";
import { SceneType } from "@prisma/client";
import { useTranslations } from "next-intl";
import { cardClass, inputClass, removeButtonClass, textareaClass } from "../editor/editor-styles";

type LegacyDraftProps = {
  scenes: ImportedScene[];
  onChange: (scenes: ImportedScene[]) => void;
};

/** Editable scene list of an answer in the old format. */
export function LegacyDraft({ scenes, onChange }: LegacyDraftProps) {
  const t = useTranslations("generation.legacy");
  const tb = useTranslations("bridge");
  const patch = (index: number, value: Partial<ImportedScene>) =>
    onChange(scenes.map((scene, row) => (row === index ? { ...scene, ...value } : scene)));

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium">{t("title", { count: scenes.length })}</h3>
      <ul className="space-y-3">
        {scenes.map((scene, index) => (
          <li key={scene.sceneKey} className={cardClass}>
            <div className="flex items-center justify-between gap-2">
              <code className="text-xs text-muted">{scene.sceneKey}</code>
              <button
                type="button"
                onClick={() => onChange(scenes.filter((_, row) => row !== index))}
                className={removeButtonClass}
              >
                {t("remove")}
              </button>
            </div>
            <select
              value={scene.type}
              onChange={(event) => patch(index, { type: event.target.value as SceneType })}
              aria-label={tb("sceneType")}
              className={inputClass}
            >
              {[SceneType.STORY, SceneType.CHECK].map((type) => (
                <option key={type} value={type}>
                  {tb(`sceneTypes.${type}`)}
                </option>
              ))}
            </select>
            {(["contentRu", "contentEn"] as const).map((field) => (
              <label key={field} className="block space-y-1">
                <span className="text-xs text-muted">{tb(field === "contentRu" ? "sceneContentRu" : "sceneContentEn")}</span>
                <textarea
                  value={scene[field]}
                  onChange={(event) => patch(index, { [field]: event.target.value })}
                  rows={2}
                  className={textareaClass}
                />
              </label>
            ))}
          </li>
        ))}
      </ul>
    </div>
  );
}
