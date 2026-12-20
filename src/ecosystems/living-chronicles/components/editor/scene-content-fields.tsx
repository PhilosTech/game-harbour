"use client";

import type { Languages } from "@/ecosystems/living-chronicles/lib/editor-rows";
import { useTranslations } from "next-intl";
import { textareaClass } from "./editor-styles";

type SceneContentFieldsProps = {
  languages: Languages;
  onToggle: (lang: keyof Languages) => void;
  contentRu: string;
  contentEn: string;
};

/** Scene text per language; the toggles also decide which languages the scene's other texts use. */
export function SceneContentFields({ languages, onToggle, contentRu, contentEn }: SceneContentFieldsProps) {
  const t = useTranslations("bridge");
  const sections = [
    { lang: "en" as const, title: t("englishSection"), label: t("sceneContentEn"), value: contentEn },
    { lang: "ru" as const, title: t("russianSection"), label: t("sceneContentRu"), value: contentRu },
  ];

  return (
    <>
      {sections.map(({ lang, title, label, value }) => (
        <section key={lang} className="space-y-3 rounded-xl border border-border p-4">
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input type="checkbox" checked={languages[lang]} onChange={() => onToggle(lang)} />
            <span className="text-sm font-medium">{title}</span>
          </label>
          {languages[lang] ? (
            <label className="block space-y-2 pl-7">
              <span className="text-sm text-muted">{label}</span>
              <textarea
                name={lang === "ru" ? "contentRu" : "contentEn"}
                defaultValue={value}
                rows={6}
                maxLength={5000}
                className={textareaClass}
              />
            </label>
          ) : null}
        </section>
      ))}
    </>
  );
}
