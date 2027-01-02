import { describe, expect, it } from "vitest";
import type { RoomEventPayload } from "../room-events";
import type { RoomGameData } from "../room-game";
import { sanitizeStateForPlayers } from "../room-sanitize";
import { buildRoomState } from "../room-state";
import { build, game, persisted, players, sceneStarted } from "./fixtures";

const sampleState = build(
  persisted([
    sceneStarted,
    // Requested before the earlier roll lands, so both a prompt and a verdict are present.
    {
      type: "check_requested",
      request: {
        requestId: "r1",
        sceneKey: "terminal",
        checkId: "check-tech",
        group: "roll",
        playerId: "p2",
        isGroupRoll: true,
        helperPlayerIds: ["p1"],
        traitKey: "tech",
        traitLabel: "Tech",
        sides: 20,
        dc: 18,
        weaknessActive: true,
        rolledByHost: false,
      },
    },
    {
      type: "check_rolled",
      check: {
        requestId: "r0",
        sceneKey: "terminal",
        group: "roll",
        playerId: "p1",
        traitLabel: "Tech",
        traitValue: 3,
        helpBonus: 2,
        weaknessPenalty: 3,
        modifier: 2,
        sides: 20,
        natural: 17,
        total: 19,
        dc: 15,
        success: true,
        suggestedOutcomeId: "out-success",
      },
    },
    {
      type: "check_verdict",
      verdict: { requestId: "r0", playerId: "p1", dice: [{ sides: 20, value: 17 }], success: true },
    },
    {
      type: "outcome_applied",
      sceneKey: "terminal",
      outcomeId: "out-success",
      group: "roll",
      labelRu: "Успех",
      labelEn: "Success",
      effects: [{ variableKey: "evidence", op: "add", value: 1 }],
    },
    { type: "narration_visibility", narrationId: "shown", kind: "transition", textRu: "да", textEn: "yes", visible: true },
    { type: "narration_visibility", narrationId: "hidden", kind: "ending", textRu: "нет", textEn: "secret epilogue", visible: false },
    { type: "ending_declared", endingKey: "exposed", manual: false },
    { type: "host_preferences_updated", autoShowTransition: true },
    { type: "host_notes_updated", notes: { p1: [["suspects Boris"]] } },
    { type: "host_private_note", text: "private" },
  ]),
);

describe("sanitizeStateForPlayers", () => {
  const sanitized = sanitizeStateForPlayers(sampleState);
  const serialized = JSON.stringify(sanitized);

  it("sample host state really contains the secrets", () => {
    expect(sampleState.lastCheck?.dc).toBe(15);
    expect(sampleState.pendingCheck?.dc).toBe(18);
    expect(sampleState.variables.evidence).toBe(1);
    expect(sampleState.forecast).not.toBeNull();
  });

  it("drops roll numbers: DC, modifiers, totals, bonuses and penalties", () => {
    expect(sanitized.lastCheck).toBeNull();
    expect(sanitized.lastCheckEventId).toBeNull();
    expect(sanitized.pendingCheck).toBeNull();
    for (const key of ["dc", "modifier", "total", "traitValue", "helpBonus", "weaknessPenalty", "weaknessActive", "suggestedOutcomeId", "helperPlayerIds"]) {
      expect(serialized).not.toContain(`"${key}"`);
    }
  });

  it("keeps only dice faces and the verdict", () => {
    expect(sanitized.lastVerdict).toEqual({
      requestId: "r0",
      playerId: "p1",
      dice: [{ sides: 20, value: 17 }],
      success: true,
    });
    expect(sanitized.checkPrompt).toEqual({ requestId: "r1", playerId: "p2", traitLabel: "Tech", dice: ["d20"] });
  });

  it("shows only visible variables and their definitions", () => {
    expect(sanitized.variables).toEqual({ heat: 6 });
    expect(sanitized.game.variables.map((variable) => variable.key)).toEqual(["heat"]);
    expect(serialized).not.toContain("evidence");
  });

  it("removes template data, outcomes, journal, forecast, endings and notes", () => {
    expect(sanitized.game.endings).toEqual([]);
    expect(sanitized.game.scenes).toEqual([]);
    expect(sanitized.journal).toEqual([]);
    expect(sanitized.appliedOutcomes).toEqual([]);
    expect(sanitized.forecast).toBeNull();
    expect(sanitized.declaredEndingKey).toBeNull();
    expect(sanitized.autoShowTransition).toBe(false);
    expect(sanitized.skippedGroups).toEqual([]);
    expect(sanitized.hostNotes).toEqual({});
    expect(sanitized.hostPrivateNotes).toEqual([]);
    for (const secret of ["Epilogue", "suspects Boris", "secret epilogue", "out-success", "exposed", "private"]) {
      expect(serialized).not.toContain(secret);
    }
  });

  it("keeps only narrations the host has shown", () => {
    expect(sanitized.narrations.map((narration) => narration.narrationId)).toEqual(["shown"]);
  });
});

describe("hero sheet", () => {
  const data: RoomGameData = {
    ...game,
    level: "EXTENDED",
    heroSlots: [
      { id: "slot-engineer", key: "engineer", tags: ["tech"] },
      { id: "slot-doctor", key: "doctor", tags: [] },
      { id: "slot-pilot", key: "pilot", tags: [] },
    ],
    skillTags: [{ key: "tech", labelRu: "Техника", labelEn: "Tech" }],
    relations: [
      { slotAId: "slot-engineer", slotBId: "slot-pilot", kind: "BOND", noteRu: "", noteEn: "old friends" },
      { slotAId: "slot-doctor", slotBId: "slot-pilot", kind: "CONFLICT", noteRu: "", noteEn: "a grudge" },
    ],
  };
  const state = buildRoomState("s1", "ROOM", "ACTIVE", players, [], "", "", data);

  it("gives a player only their own skills and relations", () => {
    const sheet = sanitizeStateForPlayers(state, "p1").heroSheet;
    expect(sheet?.skills.map((skill) => skill.key)).toEqual(["tech"]);
    expect(sheet?.relations).toEqual([{ heroSlotId: "slot-pilot", kind: "BOND", noteRu: "", noteEn: "old friends" }]);
    expect(JSON.stringify(sanitizeStateForPlayers(state, "p1"))).not.toContain("a grudge");
    expect(sanitizeStateForPlayers(state).heroSheet).toBeNull();
  });

  it("has no relations on the standard level", () => {
    const standard = { ...state, game: { ...data, level: "STANDARD" as const } };
    expect(sanitizeStateForPlayers(standard, "p1").heroSheet?.relations).toEqual([]);
  });
});

describe("story log", () => {
  const applied: RoomEventPayload = {
    type: "outcome_applied", sceneKey: "terminal", outcomeId: "out-success", group: "roll",
    labelRu: "Успех", labelEn: "Success", effects: [],
  };
  const text = (visible: boolean) => ({
    type: "narration_visibility", narrationId: "transition:terminal:out-success", kind: "transition",
    textRu: "Следы", textEn: "Tracks", visible,
  }) as const;
  const logOf = (events: Parameters<typeof persisted>[0]) =>
    sanitizeStateForPlayers(build(persisted([sceneStarted, ...events])), "p1").storyLog.map((entry) => entry.textEn);

  it("has only what the host has shown and keeps it once hidden", () => {
    expect(logOf([applied])).toEqual([]);
    expect(logOf([applied, text(true)])).toEqual(["Tracks"]);
    expect(logOf([applied, text(true), text(false)])).toEqual(["Tracks"]);
  });

  it("drops the text of an undone outcome", () => {
    const events = persisted([sceneStarted, applied, text(true)]);
    const undo = { type: "event_undone", eventId: events[1].id } as const;
    expect(logOf([applied, text(true), undo])).toEqual([]);
  });
});
