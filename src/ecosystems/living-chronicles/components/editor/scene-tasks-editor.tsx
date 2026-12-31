"use client";

import { newClientId, removeAt, replaceAt, uniqueKey, type Languages, type SceneTaskRow } from "@/ecosystems/living-chronicles/lib/editor-rows";
import type { EditorRef } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { useLocale, useTranslations } from "next-intl";
import { BilingualTextFields } from "./bilingual-text-fields";
import { cardClass, inputClass, smallButtonClass } from "./editor-styles";
import { KeyInput } from "./key-input";
import { RowHeader } from "./row-header";

type SceneTasksEditorProps = {
  tasks: SceneTaskRow[];
  heroSlots: EditorRef[];
  languages: Languages;
  onChange: (tasks: SceneTaskRow[]) => void;
  onRename: (index: number, key: string) => void;
};

export function SceneTasksEditor({ tasks, heroSlots, languages, onChange, onRename }: SceneTasksEditorProps) {
  const t = useTranslations("bridge");
  const te = useTranslations("gameEditor");
  const locale = useLocale();

  return (
    <section className="space-y-3 rounded-xl border border-border p-4">
      <div className="space-y-1">
        <p className="text-sm font-medium">{t("sceneTasks")}</p>
        <p className="text-xs text-muted">{t("playerTaskHint")}</p>
      </div>
      <ul className="space-y-3">
        {tasks.map((task, index) => (
          <li key={task.clientId} className={cardClass}>
            <RowHeader title={`${t("playerTask")} ${index + 1}`} onRemove={() => onChange(removeAt(tasks, index))} />
            <BilingualTextFields
              label={t("playerTask")}
              valueRu={task.textRu}
              valueEn={task.textEn}
              languages={languages}
              maxLength={2000}
              multiline
              onChange={({ ru, en }) =>
                onChange(replaceAt(tasks, index, { ...task, textRu: ru ?? task.textRu, textEn: en ?? task.textEn }))
              }
            />
            <KeyInput value={task.key} onChange={(key) => onRename(index, key)} />
            {heroSlots.length > 0 ? (
              <label className="block space-y-1">
                <span className="text-xs text-muted">{te("taskHero")}</span>
                <select
                  value={task.heroSlotId ?? ""}
                  onChange={(event) =>
                    onChange(replaceAt(tasks, index, { ...task, heroSlotId: event.target.value || null }))
                  }
                  className={inputClass}
                >
                  <option value="">{te("taskHeroAnyone")}</option>
                  {heroSlots.map((slot) => (
                    <option key={slot.id} value={slot.id}>
                      {pickLocalizedGameText(locale, slot.labelRu, slot.labelEn) || slot.key}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => onChange([...tasks, { clientId: newClientId(), key: uniqueKey("task", tasks.map((task) => task.key)), textRu: "", textEn: "", heroSlotId: null }])}
        disabled={tasks.length >= 20}
        className={smallButtonClass}
      >
        {t("addSceneTask")}
      </button>
    </section>
  );
}
