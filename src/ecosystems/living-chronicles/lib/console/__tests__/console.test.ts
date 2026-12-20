import { describe, expect, it } from "vitest";
import type { CheckRoll } from "@/ecosystems/living-chronicles/game-state";
import { createInitialRoomState, type JournalEntry, type RoomState } from "@/session-engine/room-events";
import type { RoomOutcomeDefinition } from "@/session-engine/room-game";
import type { SessionSceneData } from "@/types/session-scene";
import { buildApplyOutcomeActions, buildHideAllButBackground } from "../console-actions";
import { formatMissing, traitLabelFor } from "../console-labels";
import { buildConsoleScene, computeNowSteps, findGroupRollEventId, findSuggestedOutcome } from "../console-scene";

function scene(order: number, overrides: Partial<SessionSceneData> = {}): SessionSceneData {
  return {
    id: `s${order}`,
    order,
    sceneKey: `scene_${order}`,
    type: "STORY",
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
  it("highlights reading first, then checks, and counts skipped groups as done", () => {
    const room = activeRoom();
    const model = buildConsoleScene(room, scenes)!;
    expect(computeNowSteps(model, room, new Set()).find((step) => !step.done)?.id).toBe("read");

    room.activeScene!.textVisible = true;
    expect(computeNowSteps(model, room, new Set()).find((step) => !step.done)?.id).toBe("checks");

    const skipped = new Set(["roll", "choice"]);
    expect(computeNowSteps(model, room, skipped).find((step) => !step.done)?.id).toBe("next");
  });
});

describe("findSuggestedOutcome", () => {
  it("takes the latest roll's suggestion while its group is open", () => {
    const room = activeRoom();
    room.journal = [rollEntry("e1", roll("roll", "lose")), rollEntry("e2", roll("roll", "win"))];
    const model = buildConsoleScene(room, scenes)!;
    expect(findSuggestedOutcome(model)).toMatchObject({ outcome: { id: "win" }, checkEventId: "e2" });
    expect(findGroupRollEventId(model, "roll")).toBe("e2");

    room.appliedOutcomes = [{ eventId: "e3", sceneKey: "scene_1", group: "roll", outcomeId: "win" }];
    expect(findSuggestedOutcome(buildConsoleScene(room, scenes)!)).toBeNull();
  });
});

describe("buildApplyOutcomeActions", () => {
  const withText = outcome("win", "roll", { textRu: "Дверь открыта" });

  it("adds the transition narration only when auto-show is on and there is text", () => {
    expect(buildApplyOutcomeActions("scene_1", withText, "e2", false)).toEqual([
      { type: "outcome_applied", sceneKey: "scene_1", outcomeId: "win", checkEventId: "e2" },
    ]);
    const actions = buildApplyOutcomeActions("scene_1", withText, undefined, true);
    expect(actions[0]).toEqual({ type: "outcome_applied", sceneKey: "scene_1", outcomeId: "win" });
    expect(actions[1]).toMatchObject({ type: "narration_visibility", kind: "transition", visible: true });
    expect(buildApplyOutcomeActions("scene_1", outcome("x", "roll"), undefined, true)).toHaveLength(1);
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
