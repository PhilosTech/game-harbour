import { describe, expect, it } from "vitest";
import type { RoomEventPayload, RoomState } from "../room-events";
import type { RoomGameData } from "../room-game";
import { sanitizeStateForPlayers } from "../room-sanitize";
import { buildRoomState } from "../room-state";
import { planTaskChoice as planChoice, planWayChange } from "../room-tasks";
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
const planTaskChoice = (state: RoomState, playerId: string, taskId: string, index: number) =>
  planChoice(state, playerId, taskId, index, () => "r1");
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
    const state = room(shown("slot-engineer"), ...plan.events, shown("slot-engineer"));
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

  it("takes a skipped task off the phones until the host brings it back", () => {
    const groups = [...new Set(room().game.scenes[0].checks.filter((check) => check.taskKey === "fix").map((check) => check.group))];
    const skip = (skipped: boolean) =>
      groups.map((group) => ({ type: "group_skipped" as const, sceneKey: "terminal", group, skipped }));
    const isDone = (...events: Parameters<typeof room>) =>
      sanitizeStateForPlayers(room(...events), "p1").activeScene?.visibleTasks[0].isDone;
    expect(groups.length).toBeGreaterThan(0);
    expect(isDone(shown("slot-engineer"), ...skip(true))).toBe(true);
    expect(isDone(shown("slot-engineer"), ...skip(true), ...skip(false))).toBeUndefined();
  });

  it("closes the choice and marks the task done once it has an outcome", () => {
    const state = room(shown("slot-engineer"), applied);
    expect(planTaskChoice(state, "p1", "task-1", 0).ok).toBe(false);
    expect(sanitizeStateForPlayers(state, "p1").activeScene?.visibleTasks[0].isDone).toBe(true);
    const undone = room(shown("slot-engineer"), applied, { type: "event_undone", eventId: "e3" });
    expect(sanitizeStateForPlayers(undone, "p1").activeScene?.visibleTasks[0].isDone).toBeUndefined();
  });

  const withDice = (heroSlotId: string | null): RoomEventPayload => ({
    ...(shown(heroSlotId) as Extract<RoomEventPayload, { type: "scene_task_visibility" }>),
    options: ["Gently"],
    optionIds: [scene.checks[0].id],
  });
  const prepared = (playerId: string, patch = {}): RoomEventPayload => ({
    type: "task_prepared",
    taskId: "task-1",
    setup: {
      playerId, isGroupRoll: false, helperPlayerIds: [], weaknessActive: false, help: false, hindrance: false, locale: "en", ...patch,
    },
  });

  it("asks for the roll with the host's conditions as soon as the way is confirmed", () => {
    const state = room(prepared("p1", { weaknessActive: true }), withDice("slot-engineer"));
    const plan = planTaskChoice(state, "p1", "task-1", 0);
    if (!plan.ok) throw new Error(plan.error);
    expect(plan.events.map((event) => event.type)).toEqual(["task_way_chosen", "check_requested"]);
    expect(plan.events[1]).toMatchObject({
      request: { requestId: "r1", checkId: scene.checks[0].id, playerId: "p1", weaknessActive: true, rolledByHost: false },
    });

    const rolling = room(prepared("p1"), withDice("slot-engineer"), ...plan.events);
    expect(planTaskChoice(rolling, "p1", "task-1", 0).ok).toBe(false);
  });

  it("gives a group task to the player the host picked and keeps the conditions from players", () => {
    const state = room(prepared("p2"), withDice(null));
    expect(planTaskChoice(state, "p1", "task-1", 0).ok).toBe(false);
    expect(planTaskChoice(state, "p2", "task-1", 0).ok).toBe(true);
    const seen = sanitizeStateForPlayers(state, "p1");
    expect(seen.taskSetups).toEqual({});
    expect(seen.activeScene?.visibleTasks[0].optionIds).toBeUndefined();
    expect(seen.activeScene?.visibleTasks[0].rollerId).toBe("p2");
  });

  it("lets the roller change the way until the roll and keeps the host's hand hidden", () => {
    const twoWays = { ...(withDice("slot-engineer") as object), options: ["Gently", "Quickly"], optionIds: [scene.checks[0].id, "other"] } as RoomEventPayload;
    const before = [prepared("p1", { help: true, hindrance: true }), twoWays];
    const plan = planTaskChoice(room(...before), "p1", "task-1", 0);
    if (!plan.ok) throw new Error(plan.error);
    const chosen = room(...before, ...plan.events);
    expect(sanitizeStateForPlayers(chosen, "p1").activeScene?.visibleTasks[0].canChangeWay).toBe(true);
    expect(sanitizeStateForPlayers(chosen, "p2").activeScene?.visibleTasks[0].canChangeWay).toBeUndefined();
    expect(JSON.stringify(chosen.checkPrompt)).not.toContain("host");

    expect(planWayChange(chosen, "p2", "task-1").ok).toBe(false);
    const change = planWayChange(chosen, "p1", "task-1");
    if (!change.ok) throw new Error(change.error);
    const reopened = room(...before, ...plan.events, ...change.events);
    expect(reopened.pendingCheck).toBeNull();
    expect(planWayChange(reopened, "p1", "task-1").ok).toBe(false);
    expect(planTaskChoice(reopened, "p1", "task-1", 0).ok).toBe(true);
  });

  it("takes advice from the others only until the roller confirms, then shows them the choice", () => {
    const helpGame: RoomGameData = { ...taskGame, addOns: ["PHONE_HELP"] };
    const play = (...events: RoomEventPayload[]) =>
      buildRoomState("s1", "ROOM", "ACTIVE", players, persisted([sceneStarted, prepared("p2"), withDice(null), ...events]), "", "", helpGame);
    const seenBy = (state: RoomState, id: string) => sanitizeStateForPlayers(state, id).activeScene?.visibleTasks[0];
    const advice = planTaskChoice(play(), "p1", "task-1", 0);
    if (!advice.ok) throw new Error(advice.error);
    expect(advice.events[0].type).toBe("task_voted");
    expect(seenBy(play(...advice.events), "p1")).toMatchObject({ ownVote: 0, voteCounts: [1] });
    expect(seenBy(play(...advice.events), "p1")?.chosenOption).toBeUndefined();

    const choice = planTaskChoice(play(), "p2", "task-1", 0);
    if (!choice.ok) throw new Error(choice.error);
    const confirmed = play(...choice.events);
    expect(planTaskChoice(confirmed, "p1", "task-1", 0).ok).toBe(false);
    expect(seenBy(confirmed, "p1")?.chosenOption).toBe(0);
    expect(seenBy(play(...choice.events, { type: "check_cancelled", requestId: "r1" }), "p1")?.chosenOption).toBeUndefined();
  });

  it("tells players who helps and when everyone does", () => {
    const seen = (patch: object) =>
      sanitizeStateForPlayers(room(prepared("p1", patch), withDice(null)), "p2").activeScene?.visibleTasks[0];
    expect(seen({})).not.toHaveProperty("helperIds");
    expect(seen({ helperPlayerIds: ["p2"] })).toMatchObject({ rollerId: "p1", helperIds: ["p2"] });
    expect(seen({ helperPlayerIds: ["p2"] })).not.toHaveProperty("isGroupRoll");
    expect(seen({ isGroupRoll: true })).toMatchObject({ helperIds: ["p2"], isGroupRoll: true });
  });
});
