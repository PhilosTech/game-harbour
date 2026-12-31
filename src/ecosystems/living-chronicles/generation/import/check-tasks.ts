import type { ImportProblem, SkeletonScene } from "../types";
import type { ImportContext } from "./context";
import { problem } from "./problems";

const MAX_WAYS = 3;

/** A task must lead somewhere: to a roll or a decision, and from there to a change in the game. */
export function taskProblems(scene: SkeletonScene, { data }: ImportContext): ImportProblem[] {
  const { sceneKey, tasks, checks, outcomes, focusRoles } = scene;
  const heroKeys = new Set(data.heroes.map((hero) => hero.key));
  const taskKeys = new Set(tasks.map((task) => task.key));
  const problems: ImportProblem[] = [];

  if (tasks.length === 0) {
    problems.push(problem("error", "scene_without_tasks", sceneKey, "The scene has no tasks, players have nothing to do"));
  }

  for (const { key, role } of tasks) {
    const path = `${sceneKey}.tasks.${key}`;
    if (role !== null && !heroKeys.has(role)) {
      problems.push(problem("error", "unknown_hero_slot", path, `Unknown hero "${role}"`, { role }));
    }
    const ways = checks.filter((check) => check.task === key);
    const groups = new Set(ways.length > 0 ? ways.map((way) => way.group) : [key]);
    const results = outcomes.filter((outcome) => groups.has(outcome.group));
    if (ways.length === 0 && results.length < 2) {
      const detail = `Task "${key}" leads nowhere: add checks with "task": "${key}", or at least two decision outcomes in group "${key}"`;
      problems.push(problem("error", "task_leads_nowhere", path, detail));
    } else if (results.every((outcome) => outcome.effects.length === 0)) {
      problems.push(problem("error", "task_without_effect", path, "No outcome of this task changes a variable"));
    }
    if (ways.length > MAX_WAYS) {
      const detail = `At most ${MAX_WAYS} ways per task, got ${ways.length}`;
      problems.push(problem("warning", "task_too_many_ways", path, detail, { max: MAX_WAYS, actual: ways.length }));
    }
  }

  const decisions = [...taskKeys].filter((key) => !checks.some((check) => check.task === key));
  const groups = new Set([...decisions, ...checks.map((check) => check.group)]);
  for (const check of checks) {
    if (taskKeys.has(check.task)) continue;
    const path = `${sceneKey}.checks.${check.group}`;
    problems.push(problem("error", "check_task_unknown", path, `Unknown task "${check.task}"`, { task: check.task }));
  }
  for (const group of new Set(outcomes.map((outcome) => outcome.group))) {
    if (groups.has(group)) continue;
    const detail = `Outcome group "${group}" belongs to no check and no task`;
    problems.push(problem("error", "outcome_group_unlinked", `${sceneKey}.outcomes`, detail, { group }));
  }

  const idle = focusRoles.filter((role) => heroKeys.has(role) && !tasks.some((task) => task.role === role));
  if (idle.length > 0) {
    const roles = idle.join(", ");
    problems.push(problem("warning", "focus_without_task", `${sceneKey}.focusRoles`, `In focus without a task: ${roles}`, { roles }));
  }
  return problems;
}
