"use client";

import type { HiddenRow } from "@/ecosystems/living-chronicles/game-state";
import { removeAt, replaceAt, type Languages } from "@/ecosystems/living-chronicles/lib/editor-rows";
import { addHiddenRow, defaultHiddenRows } from "@/ecosystems/living-chronicles/lib/hidden-rows";
import type { SceneEditorContext } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useTranslations } from "next-intl";
import { smallButtonClass } from "./editor-styles";
import { HiddenRowFields } from "./hidden-row-fields";
import { ToggleField } from "./toggle-field";

type SceneDiceFieldsProps = {
  isHazardous: boolean;
  hiddenTable: HiddenRow[] | null;
  context: SceneEditorContext;
  languages: Languages;
  onHazardChange: (isHazardous: boolean) => void;
  onTableChange: (hiddenTable: HiddenRow[] | null) => void;
};

export function SceneDiceFields(props: SceneDiceFieldsProps) {
  const { isHazardous, hiddenTable, context, languages, onHazardChange, onTableChange } = props;
  const t = useTranslations("diceEditor");

  return (
    <section className="space-y-3 rounded-xl border border-border p-4">
      <p className="text-sm font-medium">{t("sceneDiceTitle")}</p>
      <ToggleField label={t("hazardous")} hint={t("hazardousHint")} isChecked={isHazardous} onChange={onHazardChange} />
      {context.level === "EXTENDED" ? (
        <div className="space-y-3">
          <p className="text-sm font-medium">{t("hiddenTitle")}</p>
          <p className="text-xs text-muted">{t("hiddenHint")}</p>
          {hiddenTable ? (
            <>
              <ul className="space-y-3">
                {hiddenTable.map((row, index) => (
                  <HiddenRowFields
                    key={index}
                    index={index}
                    row={row}
                    variables={context.variables}
                    languages={languages}
                    onChange={(next) => onTableChange(replaceAt(hiddenTable, index, next))}
                    onRemove={() => {
                      const rest = removeAt(hiddenTable, index);
                      onTableChange(rest.length > 0 ? rest : null);
                    }}
                  />
                ))}
              </ul>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => onTableChange(addHiddenRow(hiddenTable))} disabled={hiddenTable.length >= 12} className={smallButtonClass}>
                  {t("addHiddenRow")}
                </button>
                <button type="button" onClick={() => onTableChange(null)} className={smallButtonClass}>
                  {t("removeHiddenTable")}
                </button>
              </div>
            </>
          ) : (
            <button type="button" onClick={() => onTableChange(defaultHiddenRows())} className={smallButtonClass}>
              {t("addHiddenTable")}
            </button>
          )}
        </div>
      ) : null}
    </section>
  );
}
