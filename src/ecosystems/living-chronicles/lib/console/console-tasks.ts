import { linkedGroups, type CheckDefinition, type CheckRequest } from "@/ecosystems/living-chronicles/game-state";
import { claimedHeroSlotIds } from "@/session-engine/room-checks";
import type { RoomState } from "@/session-engine/room-events";
import type { SessionSceneTaskData } from "@/types/session-scene";
import { sortRollers } from "./console-dice";
import type { ConsoleScene, OutcomeGroup, SceneCheckRoll } from "./console-scene";

export type ConsoleTask = {
  id: string;
  /** null = a roll or decision of the scene that no task refers to. */
  task: SessionSceneTaskData | null;
  /** Alternative ways to do the task; empty = a group decision without dice. */
  ways: CheckDefinition[];
  /** Outcome groups, one per way, or the decision's own group. */
  groups: OutcomeGroup[];
  /** The group whose outcome settled the task. */
  settled: OutcomeGroup | null;
  lastRoll: SceneCheckRoll | null;
};

/** Everything the scene asks of the heroes, in the order of its tasks. */
export function buildConsoleTasks(model: ConsoleScene): ConsoleTask[] {
  const checks = model.game?.checks ?? [];
  const taken = new Set<string>();

  const build = (id: string, task: SessionSceneTaskData | null, keys: string[]): ConsoleTask => {
    keys.forEach((key) => taken.add(key));
    const groups = model.outcomeGroups.filter((group) => keys.includes(group.group));
    return {
      id,
      task,
      ways: checks.filter((check) => keys.includes(check.group)),
      groups,
      settled: groups.find((group) => group.applied) ?? null,
      lastRoll: model.rolls.findLast((roll) => roll.check.group !== null && keys.includes(roll.check.group)) ?? null,
    };
  };

  const tasks = model.scene.tasks.map((task) => {
    const way = task.key ? checks.find((check) => check.taskKey === task.key) : undefined;
    return build(task.id, task, way ? linkedGroups(checks, way.group) : task.key ? [task.key] : []);
  });
  const others = [...new Set([...checks.map((check) => check.group), ...model.outcomeGroups.map((item) => item.group)])]
    .filter((group) => !taken.has(group))
    .map((group) => build(`group:${group}`, null, [group]));
  return [...tasks, ...others];
}

export const taskGroupKeys = (item: ConsoleTask): string[] => [
  ...new Set([...item.ways.map((way) => way.group), ...item.groups.map((group) => group.group)]),
];

/** Settled, skipped by the host, or nothing to settle. */
export function isTaskDone(item: ConsoleTask, skippedGroups: ReadonlySet<string>): boolean {
  return item.settled !== null || taskGroupKeys(item).every((group) => skippedGroups.has(group));
}

export function isRequestFor(item: ConsoleTask, request: CheckRequest | null): boolean {
  return Boolean(request?.checkId && item.ways.some((way) => way.id === request.checkId));
}

export type TaskPhase = "idle" | "active" | "settled" | "skipped";

export function taskPhase(item: ConsoleTask, room: RoomState, skippedGroups: ReadonlySet<string>): TaskPhase {
  if (item.settled) return "settled";
  if (taskGroupKeys(item).length > 0 && isTaskDone(item, skippedGroups)) return "skipped";
  const isOnPhones = room.activeScene?.visibleTasks.some((task) => task.id === item.task?.id) ?? false;
  const isRolled = item.lastRoll !== null || isRequestFor(item, room.pendingCheck) || isRequestFor(item, room.pairedCheck);
  return isOnPhones || isRolled ? "active" : "idle";
}

/**
 * The tasks worth the space: those being played, else the one just settled (its text is being read
 * aloud), else the next one.
 */
export function autoOpenTaskIds(items: ConsoleTask[], room: RoomState, skippedGroups: ReadonlySet<string>): Set<string> {
  const inPhase = (phase: TaskPhase) => items.filter((item) => taskPhase(item, room, skippedGroups) === phase);
  const active = inPhase("active");
  if (active.length > 0) return new Set(active.map((item) => item.id));
  const appliedAt = (item: ConsoleTask) =>
    room.appliedOutcomes.findIndex((applied) => applied.eventId === item.settled?.applied?.eventId);
  const lastSettled = inPhase("settled").sort((a, b) => appliedAt(a) - appliedAt(b)).at(-1);
  const current = lastSettled ?? inPhase("idle")[0];
  return new Set(current ? [current.id] : []);
}

/**
 * Who stands in for the roles nobody took, by task id: the hero with the fewest tasks in the
 * scene, then the best suited. A roll already made keeps its roller.
 */
export function assignStandIns(
  items: ConsoleTask[],
  room: RoomState,
  skippedGroups: ReadonlySet<string>,
): Map<string, string> {
  const claimed = new Set(claimedHeroSlotIds(room));
  const active = items.filter((item) => item.settled !== null || !isTaskDone(item, skippedGroups));
  const load = new Map(
    room.players.map((player) => {
      const slotId = player.character?.heroSlotId;
      return [player.id, slotId ? active.filter((item) => item.task?.heroSlotId === slotId).length : 0];
    }),
  );
  const unclaimed = active.filter((item) => {
    const slotId = item.ways[0]?.heroSlotId;
    return slotId != null && !claimed.has(slotId);
  });

  const standIns = new Map<string, string>();
  const assign = (item: ConsoleTask, playerId: string) => {
    standIns.set(item.id, playerId);
    load.set(playerId, (load.get(playerId) ?? 0) + 1);
  };
  for (const item of unclaimed) {
    const rollerId = item.lastRoll?.check.playerId;
    if (rollerId && load.has(rollerId)) assign(item, rollerId);
  }
  for (const item of unclaimed) {
    if (standIns.has(item.id)) continue;
    const [way] = item.ways;
    const [best] = sortRollers(room.players, room.game, way.requiredTag ?? null, way.traitKey).sort(
      (a, b) => (load.get(a.id) ?? 0) - (load.get(b.id) ?? 0),
    );
    if (best) assign(item, best.id);
  }
  return standIns;
}
