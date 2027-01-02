"use client";

import { SaveButton } from "@/ecosystems/living-chronicles/components/stages/save-button";
import { useDirty } from "@/ecosystems/living-chronicles/hooks/use-dirty";
import { useUnsavedEntry } from "@/ecosystems/living-chronicles/hooks/use-unsaved";
import type { EditorGame } from "@/ecosystems/living-chronicles/types/editor-game";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { inputClass, textareaClass } from "../editor/editor-styles";
import { buttonClass } from "../generation/styles";

const LANGUAGES = ["Ru", "En"] as const;
type Language = (typeof LANGUAGES)[number];

const TEXTS = {
  Ru: { include: "includeRussian", section: "russianSection", incomplete: "russianIncomplete" },
  En: { include: "includeEnglish", section: "englishSection", incomplete: "englishIncomplete" },
} as const;

type DetailsSectionProps = {
  game: EditorGame;
  saveLabel: string;
  onSaved: (isMovingOn: boolean) => void;
};

export function DetailsSection({ game, saveLabel, onSaved }: DetailsSectionProps) {
  const t = useTranslations("bridge");
  const [form, setForm] = useState({
    titleRu: game.titleRu,
    titleEn: game.titleEn,
    descriptionRu: game.descriptionRu,
    descriptionEn: game.descriptionEn,
    masterNotes: game.masterNotes,
  });
  const [isOn, setIsOn] = useState({
    Ru: Boolean(game.titleRu || game.descriptionRu),
    En: Boolean(game.titleEn || game.descriptionEn),
  });
  const [error, setError] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { isDirty, markSaved } = useDirty({ form, isOn });

  const change = (patch: Partial<typeof form>) => {
    setForm((current) => ({ ...current, ...patch }));
    setIsSaved(false);
  };
  const toggle = (language: Language) =>
    setIsOn((current) => {
      const next = { ...current, [language]: !current[language] };
      return next.Ru || next.En ? next : current;
    });

  const incomplete = LANGUAGES.find(
    (language) => isOn[language] && (!form[`title${language}`].trim() || !form[`description${language}`].trim()),
  );

  const submit = async (): Promise<boolean> => {
    setIsSaved(false);
    setError(incomplete ? t(TEXTS[incomplete].incomplete) : null);
    if (incomplete) return false;
    setIsSaving(true);
    try {
      const response = await fetch(`/api/games/${game.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titleRu: isOn.Ru ? form.titleRu.trim() : "",
          titleEn: isOn.En ? form.titleEn.trim() : "",
          descriptionRu: isOn.Ru ? form.descriptionRu.trim() : "",
          descriptionEn: isOn.En ? form.descriptionEn.trim() : "",
          masterNotes: form.masterNotes.trim(),
        }),
      });
      if (!response.ok) {
        const { code } = (await response.json()) as { code?: string };
        setError(code && t.has(`gameErrors.${code}`) ? t(`gameErrors.${code}`) : t("saveFailed"));
        return false;
      }
      markSaved();
      setIsSaved(true);
      return true;
    } catch {
      setError(t("saveFailed"));
      return false;
    } finally {
      setIsSaving(false);
    }
  };
  const save = async (isMovingOn: boolean) => {
    const ok = await submit();
    if (ok) onSaved(isMovingOn);
    return ok;
  };
  useUnsavedEntry("details", { isDirty, canSave: !incomplete, save: () => save(false) });

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        void save(true);
      }}
    >
      <p className="text-sm text-muted">{t("languageSectionsHint")}</p>
      {LANGUAGES.map((language) => (
        <section key={language} className="space-y-3 rounded-xl border border-border p-4">
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={isOn[language]}
              onChange={() => toggle(language)}
              aria-label={t(TEXTS[language].include)}
            />
            <span className="text-sm font-medium">{t(TEXTS[language].section)}</span>
          </label>
          {isOn[language] ? (
            <>
              <label className="block space-y-2">
                <span className="text-sm text-muted">{t(`title${language}`)}</span>
                <input
                  value={form[`title${language}`]}
                  onChange={(event) => change({ [`title${language}`]: event.target.value })}
                  maxLength={120}
                  className={inputClass}
                />
              </label>
              <label className="block space-y-2">
                <span className="text-sm text-muted">{t(`description${language}`)}</span>
                <textarea
                  value={form[`description${language}`]}
                  onChange={(event) => change({ [`description${language}`]: event.target.value })}
                  rows={3}
                  maxLength={2000}
                  className={textareaClass}
                />
              </label>
            </>
          ) : null}
        </section>
      ))}
      <label className="block space-y-2">
        <span className="text-sm font-medium">{t("masterNotes")}</span>
        <span className="block text-xs text-muted">{t("masterNotesHint")}</span>
        <textarea
          value={form.masterNotes}
          onChange={(event) => change({ masterNotes: event.target.value })}
          rows={6}
          placeholder={t("masterNotesPlaceholder")}
          className={textareaClass}
        />
      </label>
      <SaveButton
        isSaving={isSaving}
        className={buttonClass}
      >
        {saveLabel}
      </SaveButton>
      {error ? (
        <p className="text-sm text-red-400" role="alert">
          {error}
        </p>
      ) : null}
      {isSaved ? (
        <p className="text-sm text-emerald-300" role="status">
          {t("saveSuccess")}
        </p>
      ) : null}
    </form>
  );
}
