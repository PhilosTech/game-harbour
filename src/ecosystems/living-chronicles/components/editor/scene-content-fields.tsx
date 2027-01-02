"use client";

import type { Languages } from "@/ecosystems/living-chronicles/lib/editor-rows";
import type { EditorSceneDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { MAX_SCENE_TITLE_LENGTH } from "@/lib/scene-key";
import { useTranslations } from "next-intl";
import { inputClass, textareaClass } from "./editor-styles";

type SceneContentFieldsProps = {
  languages: Languages;
  onToggle: (lang: keyof Languages) => void;
  scene: Pick<EditorSceneDto, "titleRu" | "titleEn" | "contentRu" | "contentEn">;
};

/** Scene title and text per language; the toggles also decide which languages the scene's other texts use. */
export function SceneContentFields({ languages, onToggle, scene }: SceneContentFieldsProps) {
  const t = useTranslations("bridge");
  const sections = [
    { lang: "en" as const, title: t("englishSection"), label: t("sceneContentEn"), value: scene.contentEn, name: scene.titleEn },
    { lang: "ru" as const, title: t("russianSection"), label: t("sceneContentRu"), value: scene.contentRu, name: scene.titleRu },
  ];

  return (
    <>
      {sections.map(({ lang, title, label, value, name }) => (
        <section key={lang} className="space-y-3 rounded-xl border border-border p-4">
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input type="checkbox" checked={languages[lang]} onChange={() => onToggle(lang)} />
            <span className="text-sm font-medium">{title}</span>
          </label>
          {languages[lang] ? (
            <div className="space-y-3 pl-7">
              <label className="block space-y-2">
                <span className="text-sm text-muted">{t(lang === "ru" ? "sceneTitleRu" : "sceneTitleEn")}</span>
                <input
                  name={lang === "ru" ? "titleRu" : "titleEn"}
                  defaultValue={name}
                  maxLength={MAX_SCENE_TITLE_LENGTH}
                  className={inputClass}
                />
                <span className="block text-xs text-muted">{t("sceneTitleHint")}</span>
              </label>
              <label className="block space-y-2">
                <span className="text-sm text-muted">{label}</span>
                <textarea
                  name={lang === "ru" ? "contentRu" : "contentEn"}
                  defaultValue={value}
                  rows={6}
                  maxLength={5000}
                  className={textareaClass}
                />
              </label>
            </div>
          ) : null}
        </section>
      ))}
    </>
  );
}
