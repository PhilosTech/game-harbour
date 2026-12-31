import { describe, expect, it } from "vitest";
import type { RoomEventPayload } from "../room-events";
import type { RoomGameData } from "../room-game";
import { sanitizeStateForPlayers } from "../room-sanitize";
import { buildRoomState } from "../room-state";
import { planTaskChoice } from "../room-tasks";
import { game, persisted, players, sceneStarted } from "./fixtures";

const [scene] = game.scenes;
const taskGame: RoomGameData = {
  ...game,
  scenes: [{ ...scene, tasks: [{ id: "task-1", key: "fix" }], checks: [{ ...scene.checks[0], taskKey: "fix" }] }],
};
const shown = (heroSlotId: string | null): RoomEventPayload => ({
  type: "scene_task_visibility",
  taskId: "task-1",
  text: "Fix it",
  options: ["Gently", "Quickly"],
  heroSlotId,
  visible: true,
});
const room = (...events: RoomEventPayload[]) =>
  buildRoomState("s1", "ROOM", "ACTIVE", players, persisted([sceneStarted, ...events]), "", "", taskGame);
const applied: RoomEventPayload = {
  type: "outcome_applied",
  sceneKey: "terminal",
  outcomeId: "out-success",
  group: "roll",
  labelRu: "",
  labelEn: "",
  effects: [],
};

describe("choosing a way on the phone", () => {
  it("lets the hero of the task choose and keeps the choice when the task is shown again", () => {
    const plan = planTaskChoice(room(shown("slot-engineer")), "p1", "task-1", 1);
    if (!plan.ok) throw new Error(plan.error);
    const state = room(shown("slot-engineer"), plan.event, shown("slot-engineer"));
    expect(state.activeScene?.visibleTasks[0].chosenOption).toBe(1);
  });

  it("refuses another hero's task, a group task and an unknown option", () => {
    expect(planTaskChoice(room(shown("slot-engineer")), "p2", "task-1", 0).ok).toBe(false);
    expect(planTaskChoice(room(shown(null)), "p1", "task-1", 0).ok).toBe(false);
    expect(planTaskChoice(room(shown("slot-engineer")), "p1", "task-1", 2).ok).toBe(false);
    expect(planTaskChoice(room(), "p1", "task-1", 0).ok).toBe(false);
  });

  it("lets anyone choose for a role nobody took", () => {
    expect(planTaskChoice(room(shown("slot-pilot")), "p2", "task-1", 0).ok).toBe(true);
  });

  it("closes the choice and marks the task done once it has an outcome", () => {
    const state = room(shown("slot-engineer"), applied);
    expect(planTaskChoice(state, "p1", "task-1", 0).ok).toBe(false);
    expect(sanitizeStateForPlayers(state, "p1").activeScene?.visibleTasks[0].isDone).toBe(true);
    const undone = room(shown("slot-engineer"), applied, { type: "event_undone", eventId: "e3" });
    expect(sanitizeStateForPlayers(undone, "p1").activeScene?.visibleTasks[0].isDone).toBeUndefined();
  });
});
