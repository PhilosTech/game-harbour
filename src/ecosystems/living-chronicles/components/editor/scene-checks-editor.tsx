"use client";

import { MAX_CHECKS_PER_SCENE } from "@/ecosystems/living-chronicles/generation/prompt/limits";
import { removeAt, replaceAt, uniqueKey, type EditorRow, type Languages, type SceneTaskRow } from "@/ecosystems/living-chronicles/lib/editor-rows";
import type { SceneCheckDto, SceneEditorContext } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { useTranslations } from "next-intl";
import { newCheck } from "./check-defaults";
import { smallButtonClass } from "./editor-styles";
import { SceneCheckRow } from "./scene-check-row";

type SceneChecksEditorProps = {
  checks: EditorRow<SceneCheckDto>[];
  context: SceneEditorContext;
  tasks: SceneTaskRow[];
  languages: Languages;
  /** Tasks settled by a group decision; they need no roll. */
  decisionKeys: string[];
  onChange: (checks: EditorRow<SceneCheckDto>[]) => void;
};

export function SceneChecksEditor({ checks, context, tasks, languages, decisionKeys, onChange }: SceneChecksEditorProps) {
  const t = useTranslations("gameEditor");
  const groups = checks.map((check) => check.group);
  const openTasks = tasks.filter(
    ({ key }) => !decisionKeys.includes(key) && !checks.some((check) => check.taskKey === key),
  );

  const addCheck = () => onChange([...checks, newCheck(uniqueKey("roll", groups), openTasks[0]?.key ?? tasks.at(-1)?.key ?? null, checks[0])]);

  // One way per task that leads nowhere yet, each resolving its own outcome group.
  const addTaskChecks = () => {
    const taken = [...groups];
    const added = openTasks.map((task) => {
      const group = uniqueKey("roll", taken);
      taken.push(group);
      return newCheck(group, task.key, checks[0]);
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
            tasks={tasks}
            languages={languages}
            onChange={(next) => onChange(replaceAt(checks, index, next))}
            onRemove={() => onChange(removeAt(checks, index))}
          />
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={addCheck} disabled={checks.length >= MAX_CHECKS_PER_SCENE} className={smallButtonClass}>
          {t("addCheck")}
        </button>
        <button
          type="button"
          onClick={addTaskChecks}
          disabled={openTasks.length === 0 || checks.length + openTasks.length > MAX_CHECKS_PER_SCENE}
          className={smallButtonClass}
        >
          {t("addTaskChecks")}
        </button>
      </div>
    </section>
  );
}
