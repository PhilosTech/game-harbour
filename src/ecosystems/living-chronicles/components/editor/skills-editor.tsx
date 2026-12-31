"use client";

import { newClientId, removeAt, replaceAt, type Languages } from "@/ecosystems/living-chronicles/lib/editor-rows";
import type { SkillRow } from "@/ecosystems/living-chronicles/lib/dice-draft";
import { createKeyFromLabel } from "@/lib/setup-key";
import { useTranslations } from "next-intl";
import { BilingualTextFields } from "./bilingual-text-fields";
import { cardClass, smallButtonClass } from "./editor-styles";
import { KeyInput } from "./key-input";
import { RowHeader } from "./row-header";

type SkillsEditorProps = {
  skills: SkillRow[];
  languages: Languages;
  onChange: (skills: SkillRow[]) => void;
};

/** The game's skill dictionary. */
export function SkillsEditor({ skills, languages, onChange }: SkillsEditorProps) {
  const t = useTranslations("diceEditor");

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <h3 className="text-sm font-medium">{t("skillsTitle")}</h3>
        <p className="text-xs text-muted">{t("skillsHint")}</p>
      </div>
      <ul className="space-y-3">
        {skills.map((skill, index) => {
          const update = (patch: Partial<SkillRow>) => onChange(replaceAt(skills, index, { ...skill, ...patch }));
          return (
            <li key={skill.clientId} className={cardClass}>
              <RowHeader title={t("skillNumber", { number: index + 1 })} onRemove={() => onChange(removeAt(skills, index))} />
              <BilingualTextFields
                label={t("skillLabel")}
                valueRu={skill.labelRu}
                valueEn={skill.labelEn}
                languages={languages}
                maxLength={80}
                onChange={({ ru, en }) => update({ labelRu: ru ?? skill.labelRu, labelEn: en ?? skill.labelEn })}
                onBlur={() => {
                  if (!skill.key) update({ key: createKeyFromLabel(skill, `skill_${index + 1}`) });
                }}
              />
              <KeyInput value={skill.key} onChange={(key) => update({ key })} />
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onClick={() => onChange([...skills, { clientId: newClientId(), key: "", labelRu: "", labelEn: "" }])}
        disabled={skills.length >= 16}
        className={smallButtonClass}
      >
        {t("addSkill")}
      </button>
    </div>
  );
}
