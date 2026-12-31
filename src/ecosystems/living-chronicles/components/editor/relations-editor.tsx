"use client";

import type { RelationKind } from "@/ecosystems/living-chronicles/game-state";
import type { RelationRow } from "@/ecosystems/living-chronicles/lib/dice-draft";
import { newClientId, removeAt, replaceAt, type Languages } from "@/ecosystems/living-chronicles/lib/editor-rows";
import type { EditorRef } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { useLocale, useTranslations } from "next-intl";
import { BilingualTextFields } from "./bilingual-text-fields";
import { cardClass, smallButtonClass } from "./editor-styles";
import { RowHeader } from "./row-header";
import { SelectField } from "./select-field";

const KINDS: RelationKind[] = ["CONFLICT", "BOND"];

type RelationsEditorProps = {
  relations: RelationRow[];
  heroes: EditorRef[];
  languages: Languages;
  onChange: (relations: RelationRow[]) => void;
};

export function RelationsEditor({ relations, heroes, languages, onChange }: RelationsEditorProps) {
  const t = useTranslations("diceEditor");
  const locale = useLocale();
  const heroOptions = heroes.map((hero): [string, string] => [
    hero.id,
    pickLocalizedGameText(locale, hero.labelRu, hero.labelEn) || hero.key,
  ]);
  const known = new Set(heroes.map((hero) => hero.id));

  const addRelation = () =>
    onChange([
      ...relations,
      {
        clientId: newClientId(),
        slotAId: heroes[0].id,
        slotBId: heroes[1].id,
        kind: "CONFLICT",
        noteRu: "",
        noteEn: "",
      },
    ]);

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <h3 className="text-sm font-medium">{t("relationsTitle")}</h3>
        <p className="text-xs text-muted">{t("relationsHint")}</p>
      </div>
      <ul className="space-y-3">
        {relations.map((relation, index) => {
          if (!known.has(relation.slotAId) || !known.has(relation.slotBId)) return null;
          const update = (patch: Partial<RelationRow>) =>
            onChange(replaceAt(relations, index, { ...relation, ...patch }));
          return (
            <li key={relation.clientId} className={cardClass}>
              <RowHeader title={t("relationNumber", { number: index + 1 })} onRemove={() => onChange(removeAt(relations, index))} />
              <div className="grid gap-3 md:grid-cols-3">
                <SelectField label={t("firstHero")} value={relation.slotAId} options={heroOptions} onChange={(slotAId) => update({ slotAId })} />
                <SelectField label={t("secondHero")} value={relation.slotBId} options={heroOptions} onChange={(slotBId) => update({ slotBId })} />
                <SelectField
                  label={t("relationKind")}
                  value={relation.kind}
                  options={KINDS.map((kind): [string, string] => [kind, t(`relationKinds.${kind}`)])}
                  onChange={(kind) => update({ kind: kind as RelationKind })}
                />
              </div>
              <BilingualTextFields
                label={t("relationNote")}
                valueRu={relation.noteRu}
                valueEn={relation.noteEn}
                languages={languages}
                maxLength={500}
                multiline
                onChange={({ ru, en }) => update({ noteRu: ru ?? relation.noteRu, noteEn: en ?? relation.noteEn })}
              />
            </li>
          );
        })}
      </ul>
      <button type="button" onClick={addRelation} disabled={heroes.length < 2 || relations.length >= 48} className={smallButtonClass}>
        {t("addRelation")}
      </button>
    </div>
  );
}
