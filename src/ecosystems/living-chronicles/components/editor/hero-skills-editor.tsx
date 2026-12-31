"use client";

import type { SkillRow } from "@/ecosystems/living-chronicles/lib/dice-draft";
import type { EditorRef } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { useLocale, useTranslations } from "next-intl";
import { cardClass } from "./editor-styles";
import { ToggleField } from "./toggle-field";

type HeroSkillsEditorProps = {
  heroes: EditorRef[];
  skills: SkillRow[];
  /** Hero slot id -> skill row clientIds. */
  value: Record<string, string[]>;
  onChange: (value: Record<string, string[]>) => void;
};

export function HeroSkillsEditor({ heroes, skills, value, onChange }: HeroSkillsEditorProps) {
  const t = useTranslations("diceEditor");
  const locale = useLocale();
  const label = (ref: { labelRu: string; labelEn: string; key: string }) =>
    pickLocalizedGameText(locale, ref.labelRu, ref.labelEn) || ref.key;

  if (heroes.length === 0) return <p className="text-xs text-muted">{t("heroesNeeded")}</p>;
  if (skills.length === 0) return null;

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium">{t("heroSkillsTitle")}</h3>
      <div className="grid gap-3 md:grid-cols-2">
        {heroes.map((hero) => {
          const chosen = value[hero.id] ?? [];
          return (
            <fieldset key={hero.id} className={cardClass}>
              <legend className="px-1 text-sm">{label(hero)}</legend>
              <div className="flex flex-wrap gap-x-4">
                {skills.map((skill) => (
                  <ToggleField
                    key={skill.clientId}
                    label={label(skill) || t("skillUnnamed")}
                    isChecked={chosen.includes(skill.clientId)}
                    onChange={(isOn) =>
                      onChange({
                        ...value,
                        [hero.id]: isOn ? [...chosen, skill.clientId] : chosen.filter((id) => id !== skill.clientId),
                      })
                    }
                  />
                ))}
              </div>
            </fieldset>
          );
        })}
      </div>
    </div>
  );
}
