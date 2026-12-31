"use client";

import { SKILL_DCS, STRENGTH_TRAIT_PREFIX, type RollMode } from "@/ecosystems/living-chronicles/game-state";
import type { EditorRow, Languages, SceneTaskRow } from "@/ecosystems/living-chronicles/lib/editor-rows";
import type { SceneCheckDto, SceneEditorContext } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { useLocale, useTranslations } from "next-intl";
import { BilingualTextFields } from "./bilingual-text-fields";
import { CheckDiceFields } from "./check-dice-fields";
import { checkModeFields } from "./check-defaults";
import { cardClass } from "./editor-styles";
import { KeyInput } from "./key-input";
import { RowHeader } from "./row-header";
import { SelectField } from "./select-field";

type SceneCheckRowProps = {
  index: number;
  check: EditorRow<SceneCheckDto>;
  context: SceneEditorContext;
  tasks: SceneTaskRow[];
  languages: Languages;
  onChange: (check: EditorRow<SceneCheckDto>) => void;
  onRemove: () => void;
};

export function SceneCheckRow({ index, check, context, tasks, languages, onChange, onRemove }: SceneCheckRowProps) {
  const t = useTranslations("gameEditor");
  const locale = useLocale();
  const label = (ref: { labelRu: string; labelEn: string; key: string }) =>
    pickLocalizedGameText(locale, ref.labelRu, ref.labelEn) || ref.key;
  const update = (patch: Partial<EditorRow<SceneCheckDto>>) => onChange({ ...check, ...patch });
  const select = (value: string, onSelect: (value: string) => void, title: string, options: [string, string][]) => (
    <SelectField label={title} value={value} options={options} onChange={onSelect} />
  );

  const traitOptions: [string, string][] = [
    ["", t("traitNone")],
    ...context.traits.map((trait): [string, string] => [trait.key, label(trait)]),
    ...context.heroSlots.map((slot): [string, string] => [
      `${STRENGTH_TRAIT_PREFIX}${slot.key}`,
      t("strengthOf", { hero: label(slot) }),
    ]),
  ];

  return (
    <li className={cardClass}>
      <RowHeader title={`${t("checkNumber", { number: index + 1 })} · d${check.die}`} onRemove={onRemove} />
      <BilingualTextFields
        label={t("wayLabel")}
        valueRu={check.labelRu}
        valueEn={check.labelEn}
        languages={languages}
        maxLength={120}
        onChange={({ ru, en }) => update({ labelRu: ru ?? check.labelRu, labelEn: en ?? check.labelEn })}
      />
      <div className="grid gap-3 md:grid-cols-2">
        {select(check.taskKey ?? "", (taskKey) => update({ taskKey: taskKey || null }), t("checkTask"), [
          ["", t("checkTaskNone")],
          ...tasks.map((task, at): [string, string] => [task.key, t("taskOption", { number: at + 1, key: task.key })]),
        ])}
        <KeyInput value={check.group} onChange={(group) => update({ group })} label={t("outcomeGroup")} />
        {select(check.mode, (mode) => update(checkModeFields(mode as RollMode, context.level)), t("checkMode"), [
          ["SKILL", t("rollModes.SKILL")],
          ["SCALE", t("rollModes.SCALE", { die: checkModeFields("SCALE", context.level).die })],
        ])}
        {check.mode === "SKILL" ? (
          <>
            {select(check.traitKey ?? "", (traitKey) => update({ traitKey: traitKey || null }), t("checkTrait"), traitOptions)}
            {select(String(check.dc ?? ""), (dc) => update({ dc: Number(dc) }), t("checkDc"),
              SKILL_DCS.map((dc): [string, string] => [String(dc), t(`dcLabels.${dc}`, { dc })]),
            )}
            <CheckDiceFields check={check} context={context} onChange={update} />
          </>
        ) : null}
      </div>
    </li>
  );
}
