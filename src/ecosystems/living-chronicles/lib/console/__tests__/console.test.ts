import { describe, expect, it } from "vitest";
import type { CheckRoll } from "@/ecosystems/living-chronicles/game-state";
import { createInitialRoomState, type JournalEntry, type RoomState } from "@/session-engine/room-events";
import type { RoomOutcomeDefinition } from "@/session-engine/room-game";
import type { SessionSceneData } from "@/types/session-scene";
import { buildApplyOutcomeAction, buildHideAllButBackground, buildTaskVisibilityAction } from "../console-actions";
import { formatMissing, traitLabelFor } from "../console-labels";
import { buildConsoleScene, findGroupRollEventId } from "../console-scene";
import { successChance } from "../console-dice";
import { computeNowSteps } from "../console-steps";
import { assignStandIns, autoOpenTaskIds, buildConsoleTasks, isTaskDone } from "../console-tasks";

function scene(order: number, overrides: Partial<SessionSceneData> = {}): SessionSceneData {
  return {
    id: `s${order}`,
    order,
    sceneKey: `scene_${order}`,
    type: "STORY",
    titleRu: "",
    titleEn: "",
    contentRu: "Текст",
    contentEn: "",
    hostOnlyNotes: null,
    imageUrl: null,
    tasks: [],
    illustrations: [],
    ...overrides,
  };
}

function outcome(id: string, group: string, overrides: Partial<RoomOutcomeDefinition> = {}): RoomOutcomeDefinition {
  return {
    id,
    order: 0,
    group,
    match: null,
    effects: [],
    labelRu: id,
    labelEn: id,
    textRu: null,
    textEn: null,
    ...overrides,
  };
}

function roll(group: string, suggestedOutcomeId: string | null): CheckRoll {
  return {
    requestId: "r",
    sceneKey: "scene_1",
    group,
    playerId: "p1",
    traitLabel: "Tech",
    traitValue: 2,
    helpBonus: 0,
    weaknessPenalty: 0,
    modifier: 2,
    sides: 20,
    natural: 14,
    total: 16,
    dc: 12,
    success: true,
    suggestedOutcomeId,
  };
}

function rollEntry(eventId: string, check: CheckRoll): JournalEntry {
  return { eventId, createdAt: "", kind: "check_rolled", check };
}

const scenes = [scene(1), scene(2, { type: "NOTE" }), scene(3)];

function activeRoom(sceneKey = "scene_1"): RoomState {
  const room = createInitialRoomState("s", "ABCD");
  room.phase = "ACTIVE";
  room.activeScene = {
    sceneKey,
    sceneOrder: 1,
    text: "Текст",
    textVisible: false,
    visibleTasks: [],
    visibleIllustrations: [],
  };
  room.game.scenes = [
    {
      sceneKey: "scene_1",
      order: 1,
      checks: [{ id: "c1", order: 0, group: "roll", mode: "SKILL", die: 20, traitKey: "tech", dc: 12, heroSlotId: null }],
      outcomes: [outcome("win", "roll"), outcome("lose", "roll"), outcome("talk", "choice")],
    },
  ];
  return room;
}

describe("buildConsoleScene", () => {
  it("skips NOTE scenes when finding the next scene and flags the final one", () => {
    expect(buildConsoleScene(activeRoom(), scenes)?.nextScene?.sceneKey).toBe("scene_3");
    expect(buildConsoleScene(activeRoom("scene_3"), scenes)?.isFinalScene).toBe(true);
  });

  it("groups outcomes and marks applied groups", () => {
    const room = activeRoom();
    room.appliedOutcomes = [{ eventId: "e1", sceneKey: "scene_1", group: "choice", outcomeId: "talk" }];
    const model = buildConsoleScene(room, scenes);
    expect(model?.outcomeGroups.map((group) => [group.group, group.applied?.outcomeId ?? null])).toEqual([
      ["roll", null],
      ["choice", "talk"],
    ]);
  });
});

describe("computeNowSteps", () => {
  it("highlights reading first, then tasks, and counts skipped groups as done", () => {
    const room = activeRoom();
    const model = buildConsoleScene(room, scenes)!;
    expect(computeNowSteps(model, room, new Set()).find((step) => !step.done)?.id).toBe("read");

    room.activeScene!.wasTextShown = true;
    expect(computeNowSteps(model, room, new Set()).find((step) => !step.done)?.id).toBe("tasks");

    const skipped = new Set(["roll", "choice"]);
    expect(computeNowSteps(model, room, skipped).find((step) => !step.done)?.id).toBe("next");
  });
});

describe("buildConsoleTasks", () => {
  const task = (id: string, key: string, heroSlotId: string | null = null) => ({
    id, key, order: 1, textRu: `Текст ${key}`, textEn: "", heroSlotId,
  });
  const way = (id: string, group: string, taskKey: string | null) => ({
    id, order: 0, group, taskKey, labelRu: id, labelEn: id,
    mode: "SKILL" as const, die: 20, traitKey: "tech", dc: 12, heroSlotId: null,
  });
  const taskScenes = [scene(1, { tasks: [task("t1", "fix", "slot"), task("t2", "vote")] }), scene(3)];

  function room(): RoomState {
    const state = activeRoom();
    state.game.scenes[0].checks = [way("quick", "g1", "fix"), way("careful", "g2", "fix"), way("extra", "g3", null)];
    state.game.scenes[0].outcomes = ["g1", "g2", "vote", "vote", "g3"].map((group, index) => outcome(`o${index}`, group));
    return state;
  }

  it("collects the ways of a task, decisions and rolls without a task", () => {
    const items = buildConsoleTasks(buildConsoleScene(room(), taskScenes)!);
    expect(items.map((item) => [item.id, item.ways.map((check) => check.id), item.groups.map((group) => group.group)])).toEqual([
      ["t1", ["quick", "careful"], ["g1", "g2"]],
      ["t2", [], ["vote"]],
      ["group:g3", ["extra"], ["g3"]],
    ]);
  });

  it("is done once any way is settled", () => {
    const state = room();
    state.appliedOutcomes = [{ eventId: "e1", sceneKey: "scene_1", group: "g2", outcomeId: "o1" }];
    const [first, second] = buildConsoleTasks(buildConsoleScene(state, taskScenes)!);
    expect(first.settled?.group).toBe("g2");
    expect([isTaskDone(first, new Set()), isTaskDone(second, new Set())]).toEqual([true, false]);
    expect(isTaskDone(second, new Set(["vote"]))).toBe(true);
  });

  it("opens the task being played, else the one just settled, else the next", () => {
    const open = (state: RoomState, skipped: string[] = []) => [
      ...autoOpenTaskIds(buildConsoleTasks(buildConsoleScene(state, taskScenes)!), state, new Set(skipped)),
    ];
    const state = room();
    expect(open(state)).toEqual(["t1"]);
    expect(open(state, ["g1", "g2"])).toEqual(["t2"]);
    state.appliedOutcomes = [{ eventId: "e1", sceneKey: "scene_1", group: "g2", outcomeId: "o1" }];
    expect(open(state)).toEqual(["t1"]);
    state.activeScene = { ...state.activeScene!, visibleTasks: [{ id: "t1", text: "" }, { id: "t2", text: "" }] };
    expect(open(state)).toEqual(["t2"]);
  });

  it("links the latest roll of a group", () => {
    const state = room();
    state.journal = [rollEntry("e1", roll("g1", "o0")), rollEntry("e2", roll("g1", "o0"))];
    const model = buildConsoleScene(state, taskScenes)!;
    expect(findGroupRollEventId(model, "g1")).toBe("e2");
    expect(buildConsoleTasks(model)[0].lastRoll?.eventId).toBe("e2");
  });

  it("shows players the ways or the options with the task", () => {
    const [first, second] = buildConsoleTasks(buildConsoleScene(room(), taskScenes)!);
    expect(buildTaskVisibilityAction(first, true, "ru")).toMatchObject({ taskId: "t1", options: ["quick", "careful"], heroSlotId: "slot" });
    expect(buildTaskVisibilityAction(second, true, "ru")).toMatchObject({ options: ["o2", "o3"], heroSlotId: null });
  });
});

describe("successChance", () => {
  it("counts d20 faces, with 1 and 20 decided by the die", () => {
    expect(successChance(12, 0, null)).toBe(45);
    expect(successChance(12, 5, null)).toBe(70);
    expect(successChance(12, 30, null)).toBe(95);
    expect(successChance(30, 0, null)).toBe(5);
  });
});

describe("buildApplyOutcomeAction", () => {
  it("passes the roll that led to the outcome", () => {
    expect(buildApplyOutcomeAction("scene_1", outcome("win", "roll"), "e2")).toEqual({
      type: "outcome_applied",
      sceneKey: "scene_1",
      outcomeId: "win",
      checkEventId: "e2",
    });
  });
});

describe("buildHideAllButBackground", () => {
  it("hides text, tasks, pictures and visible narrations", () => {
    const room = activeRoom();
    room.activeScene = {
      ...room.activeScene!,
      imageUrl: "bg.jpg",
      textVisible: true,
      visibleTasks: [{ id: "t1", text: "Task" }],
      visibleIllustrations: [{ id: "i1", imageUrl: "a.jpg" }],
    };
    room.narrations = [
      { narrationId: "n1", kind: "transition", textRu: "a", textEn: "", visible: true },
      { narrationId: "n2", kind: "transition", textRu: "b", textEn: "", visible: false },
    ];
    expect(buildHideAllButBackground(room).map((action) => action.type)).toEqual([
      "scene_text_visibility",
      "scene_task_visibility",
      "scene_illustration_visibility",
      "narration_visibility",
    ]);
  });
});

describe("console labels", () => {
  it("resolves strength traits through the hero slot", () => {
    const room = activeRoom();
    room.game.heroSlots = [{ id: "slot1", key: "engineer" }];
    room.lobby.heroSlots = [
      {
        id: "slot1",
        order: 0,
        labelRu: "Инженер",
        labelEn: "Engineer",
        strengthTraitRu: "Техника",
        strengthTraitEn: "Tech",
        strengthValue: 5,
        weaknessTraitRu: "",
        weaknessTraitEn: "",
        weaknessValue: 3,
        claimedByPlayerId: null,
      },
    ];
    expect(traitLabelFor("strength:engineer", room.game, room.lobby, "en")).toBe("Tech");
    expect(traitLabelFor(null, room.game, room.lobby, "en")).toBeNull();
  });

  it("formats missing conditions as distance", () => {
    const room = activeRoom();
    room.game.variables = [
      {
        key: "evidence",
        kind: "COUNTER",
        minValue: 0,
        maxValue: 3,
        initialValue: 0,
        options: null,
        order: 0,
        labelRu: "Доказательства",
        labelEn: "Evidence",
        visibleToPlayers: false,
      },
    ];
    const flags = { on: "yes", off: "no" };
    expect(formatMissing({ variableKey: "evidence", op: "gte", value: 2 }, 1, room.game, "en", flags)).toBe(
      "Evidence +1",
    );
  });
});

describe("assignStandIns", () => {
  const slots = ["hippo", "giraffe", "sloth", "monkey"];
  const player = (id: string, slot: string) => ({
    id,
    displayName: id,
    character: {
      heroSlotId: slot,
      heroLabelRu: "",
      heroLabelEn: "",
      strengthTraitRu: "",
      strengthTraitEn: "",
      strengthValue: 5,
      weaknessTraitRu: "",
      weaknessTraitEn: "",
      weaknessValue: 3,
      rolledTraits: [],
      isReady: true,
    },
  });
  const setup = (requiredTag: string | null = null) => {
    const room = activeRoom();
    room.players = [player("p1", "giraffe"), player("p2", "sloth")];
    room.game.heroSlots = slots.map((id) => ({ id, key: id, tags: id === "sloth" ? ["water"] : [] }));
    room.game.scenes[0].checks = ["hippo", "giraffe", "monkey"].map((slot, order) => ({
      id: `c-${slot}`,
      order,
      group: slot,
      taskKey: slot,
      mode: "SKILL" as const,
      die: 20,
      traitKey: null,
      dc: 12,
      heroSlotId: slot,
      requiredTag,
    }));
    room.game.scenes[0].outcomes = ["hippo", "giraffe", "monkey"].map((slot) => outcome(`win-${slot}`, slot));
    const tasks = ["hippo", "giraffe", "monkey"].map((slot, order) => ({
      id: slot,
      order,
      key: slot,
      textRu: slot,
      textEn: slot,
      heroSlotId: slot,
    }));
    return { room, scenes: [scene(1, { tasks })] };
  };
  const assign = ({ room, scenes: list }: ReturnType<typeof setup>, skipped: string[] = []) =>
    Object.fromEntries(assignStandIns(buildConsoleTasks(buildConsoleScene(room, list)!), room, new Set(skipped)));

  it("gives free roles to the heroes with the fewest tasks and leaves taken roles alone", () => {
    expect(assign(setup())).toEqual({ hippo: "p2", monkey: "p1" });
  });

  it("prefers the needed skill only between equally busy heroes", () => {
    expect(assign(setup("water"), ["giraffe"])).toEqual({ hippo: "p2", monkey: "p1" });
  });

  it("keeps the hero who already rolled and balances the rest around them", () => {
    const data = setup();
    data.room.journal = [rollEntry("e1", { ...roll("monkey", null), playerId: "p2" })];
    expect(assign(data)).toEqual({ monkey: "p2", hippo: "p1" });
  });
});
