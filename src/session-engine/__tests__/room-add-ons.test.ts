import { describe, expect, it } from "vitest";
import { EMPTY_SCENE_ADD_ONS, type AddOn } from "@/ecosystems/living-chronicles/add-ons/types";
import { canUseItem, isSceneOpen, listEchoes, listFoundItems, listGoals, twistDcShift } from "../room-add-ons";
import { planPlayerCheckRoll } from "../room-checks";
import { findCostlySuccess } from "../room-costly-success";
import { linkToRoll } from "../room-outcomes";
import type { RoomEventPayload, RoomState } from "../room-events";
import type { RoomGameData } from "../room-game";
import { planHostAction, type PlannedHostAction } from "../room-host-actions";
import { sanitizeStateForPlayers } from "../room-sanitize";
import { buildRoomState } from "../room-state";
import { planHelpOffer, planTaskChoice } from "../room-tasks";
import { game, persisted, players, sceneStarted } from "./fixtures";

const [terminal] = game.scenes;
const evidence = (value: number) => ({ variableKey: "evidence", op: "gte" as const, value });
const texts = (text: string) => ({ textRu: text, textEn: text });

const fullGame = (...addOns: AddOn[]): RoomGameData => ({
  ...game,
  addOns,
  goals: [{ role: "engineer", ...texts("Goal"), conditions: [evidence(1)] }],
  items: [{ key: "key_card", labelRu: "Карта", labelEn: "Card", sceneKey: "terminal", taskKey: "fix" }],
  scenes: [
    {
      ...terminal,
      tasks: [
        { id: "task-1", key: "fix" },
        { id: "task-2", key: "watch" },
      ],
      checks: [
        { ...terminal.checks[0], taskKey: "fix", heroSlotId: "slot-engineer" },
        { ...terminal.checks[0], id: "check-watch", group: "watch", taskKey: "watch", heroSlotId: "slot-doctor" },
      ],
      // The failure costs heat, as in a real game.
      outcomes: terminal.outcomes.map((outcome) =>
        outcome.id === "out-failure"
          ? { ...outcome, textRu: "Провал", effects: [{ variableKey: "heat", op: "add" as const, value: -2 }] }
          : { ...outcome, textRu: "Успех" },
      ),
      addOns: {
        ...EMPTY_SCENE_ADD_ONS,
        pair: ["fix", "watch"],
        twist: { ...texts("Twist"), effects: [{ variableKey: "heat", op: "add", value: -1 }], harderTrait: "tech", easierTrait: null },
      },
    },
    { ...terminal, sceneKey: "left", order: 2, checks: [], outcomes: [], addOns: { ...EMPTY_SCENE_ADD_ONS, onlyIf: [evidence(1)] } },
    {
      ...terminal,
      sceneKey: "right",
      order: 3,
      checks: [],
      outcomes: [],
      addOns: {
        ...EMPTY_SCENE_ADD_ONS,
        onlyIf: [{ variableKey: "evidence", op: "lt", value: 1 }],
        echoes: [{ conditions: [evidence(1)], ...texts("Echo") }],
      },
    },
  ],
});

/** A tiny server: plans actions, stores their events and rebuilds the room. */
function table(...addOns: AddOn[]) {
  const events: RoomEventPayload[] = [sceneStarted];
  const state = (): RoomState =>
    buildRoomState("s1", "ROOM", "ACTIVE", players, persisted(events), "", "", fullGame(...addOns));
  let requests = 0;
  const store = (plan: { ok: true; events: RoomEventPayload[] } | { ok: false; error: string }) => {
    if (!plan.ok) return plan.error;
    let rollId: string | null = null;
    for (const event of plan.events) {
      events.push(linkToRoll(event, rollId));
      if (event.type === "check_rolled") rollId = `e${events.length}`;
    }
    return null;
  };
  /** `face` is what the d20 shows. */
  const act = (action: PlannedHostAction, face = 10) =>
    store(planHostAction(action, state(), { newId: () => `r${(requests += 1)}`, rng: () => (face - 0.5) / 20 }));
  return { state, act, store, push: (...items: RoomEventPayload[]) => void events.push(...items) };
}

const draft = {
  sceneKey: "terminal",
  checkId: "check-tech",
  group: "roll",
  playerId: "p1",
  isGroupRoll: false,
  helperPlayerIds: [],
  traitKey: "tech",
  traitLabel: "Tech",
  sides: 20,
  dc: 12,
  weaknessActive: false,
  rolledByHost: true,
};
const roll = (overrides: Partial<typeof draft> & { itemKey?: string } = {}, alongside?: boolean): PlannedHostAction => ({
  type: "check_requested",
  request: { ...draft, ...overrides },
  ...(alongside ? { alongside } : {}),
});
const lastOutcome = (state: RoomState) => {
  const entry = state.journal.findLast((item) => item.kind === "outcome_applied" && !item.undone);
  if (entry?.kind !== "outcome_applied") throw new Error("No outcome");
  return entry;
};

describe("success at a cost", () => {
  it("turns a near miss into the success plus one step of the counter, and one undo takes it back", () => {
    const room = table("COSTLY_SUCCESS");
    room.act(roll(), 7); // 7 + 3 = 10 against 12
    const failure = lastOutcome(room.state());
    expect(failure.outcomeId).toBe("out-failure");
    expect(findCostlySuccess(room.state(), failure.eventId)?.prices).toEqual([{ variableKey: "heat", op: "add", value: -1 }]);

    expect(room.act({ type: "costly_success", eventId: failure.eventId, variableKey: "heat" })).toBeNull();
    const success = lastOutcome(room.state());
    expect(success).toMatchObject({ outcomeId: "out-success", checkEventId: failure.checkEventId });
    expect(room.state().variables).toMatchObject({ heat: 5, evidence: 1 });
    expect(room.state().narrations.filter((item) => item.visible).map((item) => item.textRu)).not.toContain("Провал");

    room.act({ type: "event_undone", eventId: success.eventId });
    expect(room.state().variables).toMatchObject({ heat: 6, evidence: 0 });
  });

  it("is not offered for a wide miss, a natural 1, an unknown counter or a game without the add-on", () => {
    const wide = table("COSTLY_SUCCESS");
    wide.act(roll(), 5);
    expect(findCostlySuccess(wide.state(), lastOutcome(wide.state()).eventId)).toBeNull();

    const one = table("COSTLY_SUCCESS");
    one.act(roll({ dc: 5 }), 1);
    expect(findCostlySuccess(one.state(), lastOutcome(one.state()).eventId)).toBeNull();

    const off = table();
    off.act(roll(), 7);
    const { eventId } = lastOutcome(off.state());
    expect(off.act({ type: "costly_success", eventId, variableKey: "heat" })).not.toBeNull();

    const near = table("COSTLY_SUCCESS");
    near.act(roll(), 7);
    const failed = lastOutcome(near.state()).eventId;
    expect(near.act({ type: "costly_success", eventId: failed, variableKey: "evidence" })).not.toBeNull();
  });
});

describe("paired rolls", () => {
  const second = { checkId: "check-watch", playerId: "p2", rolledByHost: false };

  it("names the partner only while both tasks of the pair are shown", () => {
    const show = (taskId: string, heroSlotId: string): RoomEventPayload => ({
      type: "scene_task_visibility", taskId, text: "Task", heroSlotId, visible: true,
    });
    const room = table("PAIR_TASKS");
    const partners = () =>
      sanitizeStateForPlayers(room.state(), "p1").activeScene?.visibleTasks.map((task) => task.partnerId);
    room.push(show("task-1", "slot-engineer"));
    expect(partners()).toEqual([undefined]);
    room.push(show("task-2", "slot-doctor"));
    expect(partners()).toEqual(["p2", "p1"]);
  });

  it("keeps both requests, and either hero can roll first", () => {
    const room = table("PAIR_TASKS");
    room.act(roll({ rolledByHost: false }));
    expect(room.act(roll(second, true))).toBeNull();
    const { pendingCheck, pairedCheck, pairedPrompt } = room.state();
    expect([pendingCheck?.playerId, pairedCheck?.playerId, pairedPrompt?.playerId]).toEqual(["p1", "p2", "p2"]);
    expect(sanitizeStateForPlayers(room.state(), "p2")).toMatchObject({ pendingCheck: null, pairedCheck: null });

    expect(room.store(planPlayerCheckRoll(room.state(), "p2", pairedCheck?.requestId ?? "", () => 0.5))).toBeNull();
    expect(room.state().pendingCheck?.playerId).toBe("p1");
    expect(room.state().pairedCheck).toBeNull();
    expect(room.store(planPlayerCheckRoll(room.state(), "p1", pendingCheck?.requestId ?? "", () => 0.5))).toBeNull();
    expect(room.state().pendingCheck).toBeNull();
  });

  it("needs two different heroes and the add-on; otherwise a request replaces the old one", () => {
    const room = table("PAIR_TASKS");
    room.act(roll({ rolledByHost: false }));
    expect(room.act(roll({ checkId: "check-watch", rolledByHost: false }, true))).not.toBeNull();
    room.act(roll(second));
    expect(room.state().pendingCheck?.playerId).toBe("p2");
    expect(room.state().pairedCheck).toBeNull();

    const off = table();
    off.act(roll({ rolledByHost: false }));
    expect(off.act(roll(second, true))).not.toBeNull();
  });
});

describe("help and votes from phones", () => {
  const helpersOf = (state: RoomState, taskId: string) =>
    state.activeScene?.visibleTasks.find((task) => task.id === taskId)?.helpers;
  const shown = (taskId: string, heroSlotId: string | null): RoomEventPayload => ({
    type: "scene_task_visibility",
    taskId,
    text: "Task",
    options: ["A", "B"],
    heroSlotId,
    visible: true,
  });
  const chosen = (plan: ReturnType<typeof planTaskChoice>) => (plan.ok ? plan.events : []);
const single = (plan: { ok: true; event: RoomEventPayload } | { ok: false; error: string }) => {
    if (!plan.ok) throw new Error(plan.error);
    return plan.event;
  };

  it("lets a player offer help in one place at a time and keeps the offer when the task is shown again", () => {
    const room = table("PHONE_HELP");
    room.push(shown("task-1", "slot-engineer"), shown("task-2", "slot-pilot"));
    room.push(single(planHelpOffer(room.state(), "p2", "task-1", true)), shown("task-1", "slot-engineer"));
    expect(helpersOf(room.state(), "task-1")).toEqual(["p2"]);
    room.push(single(planHelpOffer(room.state(), "p2", "task-2", true)));
    expect(["task-1", "task-2"].map((id) => helpersOf(room.state(), id))).toEqual([[], ["p2"]]);
    expect(planHelpOffer(room.state(), "p1", "task-1", true).ok).toBe(false);
  });

  it("counts votes on a group task without telling who voted", () => {
    const room = table("PHONE_HELP");
    room.push(shown("task-1", null));
    room.push(...chosen(planTaskChoice(room.state(), "p1", "task-1", 1, () => "r1")));
    room.push(...chosen(planTaskChoice(room.state(), "p2", "task-1", 0, () => "r1")));
    room.push(...chosen(planTaskChoice(room.state(), "p2", "task-1", 1, () => "r1")));
    const [task] = sanitizeStateForPlayers(room.state(), "p1").activeScene?.visibleTasks ?? [];
    expect(task).toMatchObject({ voteCounts: [0, 2], ownVote: 1 });
    expect(task?.chosenOption).toBeUndefined();
    expect(task).not.toHaveProperty("votes");
  });

  it("is refused without the add-on", () => {
    const room = table();
    room.push(shown("task-1", "slot-engineer"));
    expect(planHelpOffer(room.state(), "p2", "task-1", true).ok).toBe(false);
  });
});

describe("twist", () => {
  it("applies once, shifts the difficulty and is taken back by undo", () => {
    const room = table("TWIST");
    expect(twistDcShift(room.state(), "tech")).toBe(0);
    expect(room.act({ type: "twist_applied", sceneKey: "terminal" })).toBeNull();
    expect(room.state().variables.heat).toBe(5);
    expect(twistDcShift(room.state(), "tech")).toBe(2);
    expect(room.act({ type: "twist_applied", sceneKey: "terminal" })).not.toBeNull();

    const entry = room.state().journal.find((item) => item.kind === "twist_applied");
    room.act({ type: "event_undone", eventId: entry?.eventId ?? "" });
    expect(room.state().variables.heat).toBe(6);
    expect(twistDcShift(room.state(), "tech")).toBe(0);
  });
});

describe("items", () => {
  it("is found with the success, spent by one roll and given back when its outcome is undone", () => {
    const room = table("ITEMS");
    expect(room.act(roll({ itemKey: "key_card" }))).not.toBeNull();
    room.act(roll(), 15);
    expect(listFoundItems(room.state())).toMatchObject([{ isUsed: false }]);

    // An open roll without outcomes of its own does not spend the item for good.
    room.act(roll({ checkId: "check-watch", itemKey: "key_card" }), 15);
    room.push({
      type: "outcome_applied",
      sceneKey: "terminal",
      outcomeId: "x",
      group: "watch",
      labelRu: "",
      labelEn: "",
      effects: [],
      checkEventId: room.state().journal.findLast((item) => item.kind === "check_rolled")?.eventId,
    });
    expect(canUseItem(room.state(), "key_card")).toBe(false);
    expect(sanitizeStateForPlayers(room.state(), "p1").inventory).toEqual([
      { key: "key_card", labelRu: "Карта", labelEn: "Card", isUsed: true },
    ]);
    room.act({ type: "event_undone", eventId: lastOutcome(room.state()).eventId });
    expect(canUseItem(room.state(), "key_card")).toBe(true);
  });

  it("is not found with a failure", () => {
    const room = table("ITEMS");
    room.act(roll(), 2);
    expect(listFoundItems(room.state())).toEqual([]);
  });
});

describe("story add-ons", () => {
  const adjust = (value: number): PlannedHostAction => ({ type: "variable_adjusted", key: "evidence", value });

  it("adds an echo only while its conditions hold", () => {
    const room = table("ECHOES");
    expect(listEchoes(room.state(), "right")).toEqual([]);
    room.act(adjust(1));
    expect(listEchoes(room.state(), "right")).toHaveLength(1);
  });

  it("opens one of the two scenes and keeps the other closed after it was played", () => {
    const room = table("BRANCHES");
    const open = () => ["terminal", "left", "right"].map((key) => isSceneOpen(room.state(), key));
    expect(open()).toEqual([true, false, true]);
    room.act(adjust(1));
    expect(open()).toEqual([true, true, false]);
    room.push({ type: "scene_started", sceneKey: "left", sceneOrder: 2, text: "Left" });
    room.act(adjust(0));
    expect(isSceneOpen(room.state(), "right")).toBe(false);
  });

  it("shows a goal only to its own hero and the progress only to the host", () => {
    const room = table("PERSONAL_GOALS");
    room.act(adjust(1));
    expect(listGoals(room.state())).toMatchObject([{ heroSlotId: "slot-engineer", isMet: true }]);
    expect(JSON.stringify(sanitizeStateForPlayers(room.state(), "p1"))).toContain('"goal"');
    expect(JSON.stringify(sanitizeStateForPlayers(room.state(), "p2"))).not.toContain("Goal");
  });

  it("leaves a game without add-ons as it was", () => {
    const room = table();
    room.act(adjust(1));
    expect(listEchoes(room.state(), "right")).toEqual([]);
    expect(isSceneOpen(room.state(), "right")).toBe(true);
    expect(listGoals(room.state())).toEqual([]);
    expect(listFoundItems(room.state())).toEqual([]);
    expect(room.act({ type: "twist_applied", sceneKey: "terminal" })).not.toBeNull();
  });
});
