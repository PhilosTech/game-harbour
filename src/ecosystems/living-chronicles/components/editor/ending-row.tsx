"use client";

import type { GameEndingDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { createKeyFromLabel } from "@/lib/setup-key";
import { useTranslations } from "next-intl";
import { BilingualTextFields } from "./bilingual-text-fields";
import { ConditionsEditor } from "./conditions-editor";
import type { EditorRow, Languages } from "@/ecosystems/living-chronicles/lib/editor-rows";
import { cardClass } from "./editor-styles";
import { KeyInput } from "./key-input";
import { RowHeader } from "./row-header";
import type { VariableRef } from "./variable-defaults";

type EndingRowProps = {
  index: number;
  ending: EditorRow<GameEndingDto>;
  variables: VariableRef[];
  languages: Languages;
  onChange: (ending: EditorRow<GameEndingDto>) => void;
  onRemove: () => void;
  onMove: (offset: -1 | 1) => void;
};

export function EndingRow({ index, ending, variables, languages, onChange, onRemove, onMove }: EndingRowProps) {
  const t = useTranslations("gameEditor");
  const update = (patch: Partial<EditorRow<GameEndingDto>>) => onChange({ ...ending, ...patch });

  return (
    <li className={cardClass}>
      <RowHeader title={t("endingNumber", { number: index + 1 })} onRemove={onRemove} onMove={onMove} />
      <BilingualTextFields
        label={t("endingTitle")}
        valueRu={ending.titleRu}
        valueEn={ending.titleEn}
        languages={languages}
        maxLength={120}
        onChange={({ ru, en }) => update({ titleRu: ru ?? ending.titleRu, titleEn: en ?? ending.titleEn })}
        onBlur={() => {
          if (!ending.key) {
            const label = { labelRu: ending.titleRu, labelEn: ending.titleEn };
            update({ key: createKeyFromLabel(label, `ending_${index + 1}`) });
          }
        }}
      />
      <div className="grid gap-3 md:grid-cols-2 md:items-end">
        <KeyInput value={ending.key} onChange={(key) => update({ key })} />
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={ending.isFallback}
            onChange={(event) => update({ isFallback: event.target.checked, conditions: [] })}
          />
          {t("isFallback")}
        </label>
      </div>
      {ending.isFallback ? (
        <p className="text-xs text-muted">{t("fallbackHint")}</p>
      ) : (
        <ConditionsEditor
          conditions={ending.conditions}
          variables={variables}
          onChange={(conditions) => update({ conditions })}
        />
      )}
      <BilingualTextFields
        label={t("endingLeaning")}
        valueRu={ending.leaningRu}
        valueEn={ending.leaningEn}
        languages={languages}
        maxLength={2000}
        multiline
        onChange={({ ru, en }) => update({ leaningRu: ru ?? ending.leaningRu, leaningEn: en ?? ending.leaningEn })}
      />
      <BilingualTextFields
        label={t("endingEpilogue")}
        valueRu={ending.epilogueRu}
        valueEn={ending.epilogueEn}
        languages={languages}
        maxLength={5000}
        multiline
        onChange={({ ru, en }) => update({ epilogueRu: ru ?? ending.epilogueRu, epilogueEn: en ?? ending.epilogueEn })}
      />
    </li>
  );
}
