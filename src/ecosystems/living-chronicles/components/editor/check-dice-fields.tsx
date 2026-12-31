"use client";

import type { EditorRow } from "@/ecosystems/living-chronicles/lib/editor-rows";
import type { SceneCheckDto, SceneEditorContext } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { useLocale, useTranslations } from "next-intl";
import { SelectField } from "./select-field";

type CheckDiceFieldsProps = {
  check: EditorRow<SceneCheckDto>;
  context: SceneEditorContext;
  onChange: (patch: Partial<SceneCheckDto>) => void;
};

/** Required skill and favoured role of a skill check. */
export function CheckDiceFields({ check, context, onChange }: CheckDiceFieldsProps) {
  const t = useTranslations("diceEditor");
  const locale = useLocale();
  const option = (value: string, ref: { labelRu: string; labelEn: string; key: string }): [string, string] => [
    value,
    pickLocalizedGameText(locale, ref.labelRu, ref.labelEn) || ref.key,
  ];
  const skillOptions: [string, string][] = [
    ["", t("skillNotNeeded")],
    ...context.skills.map((skill) => option(skill.key, skill)),
  ];
  // A skill renamed or removed while this form was open stays visible instead of looking empty.
  if (check.requiredTag && !context.skills.some((skill) => skill.key === check.requiredTag)) {
    skillOptions.push([check.requiredTag, t("skillMissing", { key: check.requiredTag })]);
  }

  return (
    <>
      <SelectField
        label={t("requiredSkill")}
        value={check.requiredTag ?? ""}
        options={skillOptions}
        onChange={(requiredTag) => onChange({ requiredTag: requiredTag || null })}
      />
      <SelectField
        label={t("favoredRole")}
        value={check.favoredSlotId ?? ""}
        options={[["", t("favoredNone")], ...context.heroSlots.map((slot) => option(slot.id, slot))]}
        onChange={(favoredSlotId) => onChange({ favoredSlotId: favoredSlotId || null })}
      />
    </>
  );
}
