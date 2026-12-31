"use client";

import { newClientId, removeAt, replaceAt, type EditorRow, type Languages, type SceneTaskRow } from "@/ecosystems/living-chronicles/lib/editor-rows";
import type { GameVariableDto, SceneCheckDto, SceneOutcomeDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useTranslations } from "next-intl";
import { smallButtonClass } from "./editor-styles";
import { SceneOutcomeRow } from "./scene-outcome-row";

type SceneOutcomesEditorProps = {
  outcomes: EditorRow<SceneOutcomeDto>[];
  checks: EditorRow<SceneCheckDto>[];
  tasks: SceneTaskRow[];
  variables: GameVariableDto[];
  languages: Languages;
  onChange: (outcomes: EditorRow<SceneOutcomeDto>[]) => void;
};

/** Outcomes shown by group: one block per check, plus one per task without a roll (a group decision). */
export function SceneOutcomesEditor({ outcomes, checks, tasks, variables, languages, onChange }: SceneOutcomesEditorProps) {
  const t = useTranslations("gameEditor");
  const checkByGroup = new Map(checks.map((check) => [check.group, check]));
  const decisions = tasks.map((task) => task.key).filter((key) => !checks.some((check) => check.taskKey === key));
  const groups = [
    ...new Set([...checks.map((check) => check.group), ...decisions, ...outcomes.map((outcome) => outcome.group)]),
  ];

  // Inserted after the group's last outcome, so the numbers shown in errors follow the blocks.
  const addOutcome = (group: string) => {
    const outcome: EditorRow<SceneOutcomeDto> = {
      clientId: newClientId(),
      group,
      labelRu: "",
      labelEn: "",
      match: null,
      textRu: "",
      textEn: "",
      effects: [],
    };
    const lastIndex = outcomes.findLastIndex((item) => item.group === group);
    const at = lastIndex === -1 ? outcomes.length : lastIndex + 1;
    onChange([...outcomes.slice(0, at), outcome, ...outcomes.slice(at)]);
  };

  return (
    <section className="space-y-4 rounded-xl border border-border p-4">
      <div className="space-y-1">
        <p className="text-sm font-medium">{t("outcomesTitle")}</p>
        <p className="text-xs text-muted">{t("outcomesHint")}</p>
      </div>
      {groups.map((group) => {
        const check = checkByGroup.get(group) ?? null;
        return (
          <div key={group} className="space-y-3">
            <p className="text-xs font-medium">
              {check ? t("groupWithCheck", { group }) : t("groupDecision", { group })}
            </p>
            <ul className="space-y-3">
              {outcomes.map((outcome, index) =>
                outcome.group === group ? (
                  <SceneOutcomeRow
                    key={outcome.clientId}
                    number={index + 1}
                    outcome={outcome}
                    check={check}
                    groups={groups}
                    variables={variables}
                    languages={languages}
                    onChange={(next) => onChange(replaceAt(outcomes, index, next))}
                    onRemove={() => onChange(removeAt(outcomes, index))}
                  />
                ) : null,
              )}
            </ul>
            <button type="button" onClick={() => addOutcome(group)} disabled={outcomes.length >= 24} className={smallButtonClass}>
              {t("addOutcome")}
            </button>
          </div>
        );
      })}
    </section>
  );
}
