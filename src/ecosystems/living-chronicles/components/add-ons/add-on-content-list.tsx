"use client";

import { keepEnabledContent } from "@/ecosystems/living-chronicles/add-ons/content";
import type { AddOn, AddOnContent } from "@/ecosystems/living-chronicles/add-ons/types";
import type { Condition, Effect } from "@/ecosystems/living-chronicles/game-state";
import { removeAt, replaceAt, type Languages } from "@/ecosystems/living-chronicles/lib/editor-rows";
import { useTranslations } from "next-intl";
import { BilingualTextFields } from "../editor/bilingual-text-fields";

type AddOnContentListProps = {
  content: AddOnContent;
  addOns: AddOn[];
  languages: Languages;
  onChange: (content: AddOnContent) => void;
};

type SceneContent = AddOnContent["scenes"][number];

const OP_SIGN: Record<Condition["op"], string> = { eq: "=", neq: "≠", gte: "≥", lte: "≤", gt: ">", lt: "<" };
const showConditions = (conditions: Condition[]) =>
  conditions.map(({ variableKey, op, value }) => `${variableKey} ${OP_SIGN[op]} ${String(value)}`).join(", ");
const showEffects = (effects: Effect[]) =>
  effects.map(({ variableKey, op, value }) => `${variableKey} ${op === "set" ? "=" : Number(value) > 0 ? "+" : ""}${String(value)}`).join(", ");

const rowClass = "space-y-2 rounded-xl border border-border p-3 text-sm";
const removeClass = "min-h-11 text-sm text-red-300 hover:text-red-200";

/** Texts can be edited here; what they depend on comes from the AI answer. */
export function AddOnContentList({ content, addOns, languages, onChange }: AddOnContentListProps) {
  const t = useTranslations("addOns.editor");
  const tn = useTranslations("addOns.names");
  const shown = keepEnabledContent(content, addOns);
  const updateScene = (sceneKey: string, patch: Partial<SceneContent>) =>
    onChange({
      ...content,
      scenes: content.scenes.map((scene) => (scene.sceneKey === sceneKey ? { ...scene, ...patch } : scene)),
    });

  return (
    <div className="space-y-3">
      {shown.goals.map((goal, index) => (
        <div key={`goal-${goal.role}-${index}`} className={rowClass}>
          <p className="text-muted">{t("goal", { role: goal.role, conditions: showConditions(goal.conditions) })}</p>
          <BilingualTextFields
            label={tn("PERSONAL_GOALS")}
            valueRu={goal.textRu}
            valueEn={goal.textEn}
            languages={languages}
            maxLength={300}
            multiline
            onChange={({ ru = goal.textRu, en = goal.textEn }) =>
              onChange({ ...content, goals: replaceAt(content.goals, index, { ...goal, textRu: ru, textEn: en }) })
            }
          />
          <button type="button" className={removeClass} onClick={() => onChange({ ...content, goals: removeAt(content.goals, index) })}>
            {t("remove")}
          </button>
        </div>
      ))}
      {shown.items.map((item, index) => (
        <div key={`item-${item.key}-${index}`} className={rowClass}>
          <p className="text-muted">{t("item", { scene: item.sceneKey, task: item.taskKey })}</p>
          <BilingualTextFields
            label={tn("ITEMS")}
            valueRu={item.labelRu}
            valueEn={item.labelEn}
            languages={languages}
            maxLength={80}
            onChange={({ ru = item.labelRu, en = item.labelEn }) =>
              onChange({ ...content, items: replaceAt(content.items, index, { ...item, labelRu: ru, labelEn: en }) })
            }
          />
          <button type="button" className={removeClass} onClick={() => onChange({ ...content, items: removeAt(content.items, index) })}>
            {t("remove")}
          </button>
        </div>
      ))}
      {shown.scenes.map(({ sceneKey, echoes, twist, pair, onlyIf }) =>
        echoes.length === 0 && !twist && pair.length === 0 && onlyIf.length === 0 ? null : (
          <div key={sceneKey} className={rowClass}>
            <p className="font-medium">{sceneKey}</p>
            {onlyIf.length > 0 ? <p className="text-muted">{t("onlyIf", { conditions: showConditions(onlyIf) })}</p> : null}
            {pair.length > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-muted">{t("pair", { tasks: pair.join(" + ") })}</p>
                <button type="button" className={removeClass} onClick={() => updateScene(sceneKey, { pair: [] })}>
                  {t("remove")}
                </button>
              </div>
            ) : null}
            {echoes.map((echo, index) => (
              <div key={index} className="space-y-1">
                <p className="text-muted">{t("echo", { conditions: showConditions(echo.conditions) })}</p>
                <BilingualTextFields
                  label={tn("ECHOES")}
                  valueRu={echo.textRu}
                  valueEn={echo.textEn}
                  languages={languages}
                  maxLength={1000}
                  multiline
                  onChange={({ ru = echo.textRu, en = echo.textEn }) =>
                    updateScene(sceneKey, { echoes: replaceAt(echoes, index, { ...echo, textRu: ru, textEn: en }) })
                  }
                />
              </div>
            ))}
            {twist ? (
              <div className="space-y-1">
                <p className="text-muted">
                  {t("twist", {
                    harder: twist.harderTrait ?? "-",
                    easier: twist.easierTrait ?? "-",
                    effects: showEffects(twist.effects) || "-",
                  })}
                </p>
                <BilingualTextFields
                  label={tn("TWIST")}
                  valueRu={twist.textRu}
                  valueEn={twist.textEn}
                  languages={languages}
                  maxLength={2000}
                  multiline
                  onChange={({ ru = twist.textRu, en = twist.textEn }) =>
                    updateScene(sceneKey, { twist: { ...twist, textRu: ru, textEn: en } })
                  }
                />
              </div>
            ) : null}
          </div>
        ),
      )}
    </div>
  );
}
