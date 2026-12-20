"use client";

import type { EditorRow, Languages } from "@/ecosystems/living-chronicles/lib/editor-rows";
import type { SceneCheckDto, SceneOutcomeDto, GameVariableDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useTranslations } from "next-intl";
import { BilingualTextFields } from "./bilingual-text-fields";
import { EffectsEditor } from "./effects-editor";
import { cardClass, inputClass } from "./editor-styles";
import { OutcomeMatchInput } from "./outcome-match-input";
import { RowHeader } from "./row-header";

type SceneOutcomeRowProps = {
  number: number;
  outcome: EditorRow<SceneOutcomeDto>;
  check: EditorRow<SceneCheckDto> | null;
  groups: string[];
  variables: GameVariableDto[];
  languages: Languages;
  onChange: (outcome: EditorRow<SceneOutcomeDto>) => void;
  onRemove: () => void;
};

export function SceneOutcomeRow({
  number,
  outcome,
  check,
  groups,
  variables,
  languages,
  onChange,
  onRemove,
}: SceneOutcomeRowProps) {
  const t = useTranslations("gameEditor");
  const update = (patch: Partial<EditorRow<SceneOutcomeDto>>) => onChange({ ...outcome, ...patch });

  return (
    <li className={cardClass}>
      <RowHeader title={t("outcomeNumber", { number })} onRemove={onRemove} />
      <BilingualTextFields
        label={t("outcomeLabel")}
        valueRu={outcome.labelRu}
        valueEn={outcome.labelEn}
        languages={languages}
        maxLength={120}
        onChange={({ ru, en }) => update({ labelRu: ru ?? outcome.labelRu, labelEn: en ?? outcome.labelEn })}
      />
      <div className="grid gap-3 md:grid-cols-2">
        <label className="block space-y-1">
          <span className="text-xs text-muted">{t("outcomeGroup")}</span>
          <select
            value={outcome.group}
            onChange={(event) => update({ group: event.target.value, match: null })}
            className={`${inputClass} font-mono`}
          >
            {groups.map((group) => (
              <option key={group} value={group}>
                {group}
              </option>
            ))}
          </select>
        </label>
        <OutcomeMatchInput check={check} match={outcome.match} onChange={(match) => update({ match })} />
      </div>
      <BilingualTextFields
        label={t("transitionText")}
        valueRu={outcome.textRu}
        valueEn={outcome.textEn}
        languages={languages}
        maxLength={3000}
        multiline
        onChange={({ ru, en }) => update({ textRu: ru ?? outcome.textRu, textEn: en ?? outcome.textEn })}
      />
      <EffectsEditor effects={outcome.effects} variables={variables} onChange={(effects) => update({ effects })} />
    </li>
  );
}
