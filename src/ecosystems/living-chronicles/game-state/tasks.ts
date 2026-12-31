import type { CheckDefinition } from "./types";

type TaskCheck = Pick<CheckDefinition, "group" | "taskKey">;

/** Checks of one task are alternative ways to do it: one roll settles the task. */
export function waysOfTask<T extends TaskCheck>(checks: T[], taskKey: string | null | undefined): T[] {
  return taskKey ? checks.filter((check) => check.taskKey === taskKey) : [];
}

/** Outcome groups that settle a task: its ways, or the group named after it for a decision without dice. */
export function groupsOfTask(checks: TaskCheck[], taskKey: string | null | undefined): string[] {
  if (!taskKey) return [];
  const ways = waysOfTask(checks, taskKey);
  return ways.length > 0 ? ways.map((way) => way.group) : [taskKey];
}

/** The group itself and the other ways of its task: an outcome in one of them closes them all. */
export function linkedGroups(checks: TaskCheck[], group: string): string[] {
  const taskKey = checks.find((check) => check.group === group)?.taskKey;
  return taskKey ? groupsOfTask(checks, taskKey) : [group];
}
