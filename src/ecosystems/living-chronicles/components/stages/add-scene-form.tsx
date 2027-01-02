"use client";

import { SaveButton } from "@/ecosystems/living-chronicles/components/stages/save-button";
import { gameLanguages } from "@/ecosystems/living-chronicles/add-ons/story";
import { useUnsavedEntry } from "@/ecosystems/living-chronicles/hooks/use-unsaved";
import { uniqueKey } from "@/ecosystems/living-chronicles/lib/editor-rows";
import type { EditorGame } from "@/ecosystems/living-chronicles/types/editor-game";
import { MAX_SCENE_TITLE_LENGTH } from "@/lib/scene-key";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { inputClass, textareaClass } from "../editor/editor-styles";
import { buttonClass, summaryClass } from "../generation/styles";

const FIELD = { ru: "contentRu", en: "contentEn" } as const;
const TITLE_FIELD = { ru: "titleRu", en: "titleEn" } as const;
const TITLE_LABEL = { ru: "sceneTitleRu", en: "sceneTitleEn" } as const;
const LABEL = { ru: "sceneContentRu", en: "sceneContentEn" } as const;

/** Creates an empty scene with its text; tasks and rolls are added in the scene card. */
export function AddSceneForm({ game, onSaved }: { game: EditorGame; onSaved: () => void }) {
  const t = useTranslations("bridge");
  const languages = gameLanguages(game);
  const takenKeys = game.scenes.map((scene) => scene.sceneKey);
  const [sceneKey, setSceneKey] = useState(() => uniqueKey(`scene_${takenKeys.length + 1}`, takenKeys));
  const [texts, setTexts] = useState({ titleRu: "", titleEn: "", contentRu: "", contentEn: "" });
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const isFilled = languages.every((language) => texts[FIELD[language]].trim());

  const save = async (): Promise<boolean> => {
    setIsSaving(true);
    setError(null);
    try {
      const response = await fetch(`/api/games/${game.id}/scenes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sceneKey: sceneKey.trim(), type: "STORY", ...texts }),
      });
      if (response.ok) {
        onSaved();
        return true;
      }
      const { code } = (await response.json()) as { code?: string };
      setError(code && t.has(`gameErrors.${code}`) ? t(`gameErrors.${code}`) : t("saveFailed"));
    } catch {
      setError(t("saveFailed"));
    } finally {
      setIsSaving(false);
    }
    return false;
  };
  useUnsavedEntry("scenes:new", { isDirty: Object.values(texts).some(Boolean), canSave: isFilled, save });

  return (
    <details className="rounded-2xl border border-dashed border-border px-4 py-2" open={takenKeys.length === 0}>
      <summary className={summaryClass}>{t("addScene")}</summary>
      <div className="space-y-3 py-3">
        <label className="block space-y-2">
          <span className="text-sm">{t("sceneKey")}</span>
          <input
            value={sceneKey}
            onChange={(event) => setSceneKey(event.target.value)}
            maxLength={80}
            className={inputClass}
          />
          <span className="block text-xs text-muted">{t("sceneKeyHint")}</span>
        </label>
        {languages.map((language) => (
          <div key={language} className="space-y-3">
            <label className="block space-y-2">
              <span className="text-sm">{t(TITLE_LABEL[language])}</span>
              <input
                value={texts[TITLE_FIELD[language]]}
                onChange={(event) => setTexts((current) => ({ ...current, [TITLE_FIELD[language]]: event.target.value }))}
                maxLength={MAX_SCENE_TITLE_LENGTH}
                className={inputClass}
              />
              <span className="block text-xs text-muted">{t("sceneTitleHint")}</span>
            </label>
            <label className="block space-y-2">
              <span className="text-sm">{t(LABEL[language])}</span>
              <textarea
                value={texts[FIELD[language]]}
                onChange={(event) => setTexts((current) => ({ ...current, [FIELD[language]]: event.target.value }))}
                rows={5}
                className={textareaClass}
              />
            </label>
          </div>
        ))}
        <SaveButton
          isSaving={isSaving}
          onClick={() => void save()}
          isDisabled={!isFilled}
          className={buttonClass}
        >
          {t("addScene")}
        </SaveButton>
        {error ? (
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>
        ) : null}
      </div>
    </details>
  );
}
