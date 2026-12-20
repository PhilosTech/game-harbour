"use client";

import { removeAt, replaceAt, uniqueKey, type EditorRow } from "@/ecosystems/living-chronicles/lib/editor-rows";
import type { SceneCheckDto, SceneEditorContext } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useTranslations } from "next-intl";
import { newCheck } from "./check-defaults";
import { smallButtonClass } from "./editor-styles";
import { SceneCheckRow } from "./scene-check-row";

type SceneChecksEditorProps = {
  checks: EditorRow<SceneCheckDto>[];
  context: SceneEditorContext;
  /** Hero slots that have a task in this scene. */
  focusSlotIds: string[];
  onChange: (checks: EditorRow<SceneCheckDto>[]) => void;
};

export function SceneChecksEditor({ checks, context, focusSlotIds, onChange }: SceneChecksEditorProps) {
  const t = useTranslations("gameEditor");
  const groups = checks.map((check) => check.group);
  const checkedSlots = new Set(checks.map((check) => check.heroSlotId));
  const missingFocusSlots = context.heroSlots.filter(
    (slot) => focusSlotIds.includes(slot.id) && !checkedSlots.has(slot.id),
  );

  const addCheck = () => onChange([...checks, newCheck(uniqueKey("roll", groups), null, checks[0])]);

  // One check per hero in focus, each resolving its own outcome group.
  const addFocusChecks = () => {
    const taken = [...groups];
    const added = missingFocusSlots.map((slot) => {
      const group = uniqueKey(`roll_${slot.key}`, taken);
      taken.push(group);
      return newCheck(group, slot.id, checks[0]);
    });
    onChange([...checks, ...added]);
  };

  return (
    <section className="space-y-3 rounded-xl border border-border p-4">
      <div className="space-y-1">
        <p className="text-sm font-medium">{t("checksTitle")}</p>
        <p className="text-xs text-muted">{t("checksHint")}</p>
      </div>
      <ul className="space-y-3">
        {checks.map((check, index) => (
          <SceneCheckRow
            key={check.clientId}
            index={index}
            check={check}
            context={context}
            onChange={(next) => onChange(replaceAt(checks, index, next))}
            onRemove={() => onChange(removeAt(checks, index))}
          />
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={addCheck} disabled={checks.length >= 8} className={smallButtonClass}>
          {t("addCheck")}
        </button>
        <button
          type="button"
          onClick={addFocusChecks}
          disabled={missingFocusSlots.length === 0 || checks.length + missingFocusSlots.length > 8}
          title={focusSlotIds.length === 0 ? t("focusChecksHint") : undefined}
          className={smallButtonClass}
        >
          {t("addFocusChecks")}
        </button>
      </div>
    </section>
  );
}
