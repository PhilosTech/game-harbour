"use client";

import { SKILL_DCS, STRENGTH_TRAIT_PREFIX, type RollMode } from "@/ecosystems/living-chronicles/game-state";
import type { EditorRow } from "@/ecosystems/living-chronicles/lib/editor-rows";
import type { SceneCheckDto, SceneEditorContext } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { useLocale, useTranslations } from "next-intl";
import { checkModeFields } from "./check-defaults";
import { cardClass, inputClass } from "./editor-styles";
import { KeyInput } from "./key-input";
import { RowHeader } from "./row-header";

type SceneCheckRowProps = {
  index: number;
  check: EditorRow<SceneCheckDto>;
  context: SceneEditorContext;
  onChange: (check: EditorRow<SceneCheckDto>) => void;
  onRemove: () => void;
};

export function SceneCheckRow({ index, check, context, onChange, onRemove }: SceneCheckRowProps) {
  const t = useTranslations("gameEditor");
  const locale = useLocale();
  const label = (ref: { labelRu: string; labelEn: string; key: string }) =>
    pickLocalizedGameText(locale, ref.labelRu, ref.labelEn) || ref.key;
  const update = (patch: Partial<EditorRow<SceneCheckDto>>) => onChange({ ...check, ...patch });
  const select = (value: string, onSelect: (value: string) => void, aria: string, options: [string, string][]) => (
    <label className="block space-y-1">
      <span className="text-xs text-muted">{aria}</span>
      <select value={value} onChange={(event) => onSelect(event.target.value)} className={inputClass}>
        {options.map(([optionValue, text]) => (
          <option key={optionValue} value={optionValue}>
            {text}
          </option>
        ))}
      </select>
    </label>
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
      <div className="grid gap-3 md:grid-cols-2">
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
          </>
        ) : null}
        {select(check.heroSlotId ?? "", (heroSlotId) => update({ heroSlotId: heroSlotId || null }), t("checkRoller"), [
          ["", t("rollerHostChooses")],
          ...context.heroSlots.map((slot): [string, string] => [slot.id, label(slot)]),
        ])}
      </div>
    </li>
  );
}
