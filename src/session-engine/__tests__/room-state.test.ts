import { describe, expect, it } from "vitest";
import type { CheckRequest, CheckRoll } from "@/ecosystems/living-chronicles/game-state";
import type { RoomEventPayload } from "../room-events";
import { build, persisted, sceneStarted } from "./fixtures";

const request: CheckRequest = {
  requestId: "r1",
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
  rolledByHost: false,
};

const roll: CheckRoll = {
  requestId: "r1",
  sceneKey: "terminal",
  group: "roll",
  playerId: "p1",
  traitLabel: "Tech",
  traitValue: 3,
  helpBonus: 0,
  weaknessPenalty: 0,
  modifier: 3,
  sides: 20,
  natural: 10,
  total: 13,
  dc: 12,
  success: true,
  suggestedOutcomeId: "out-success",
};

function outcome(outcomeId: "out-success" | "out-failure"): RoomEventPayload {
  const isSuccess = outcomeId === "out-success";
  return {
    type: "outcome_applied",
    sceneKey: "terminal",
    outcomeId,
    group: "roll",
    labelRu: isSuccess ? "Успех" : "Провал",
    labelEn: isSuccess ? "Success" : "Failure",
    effects: isSuccess
      ? [{ variableKey: "evidence", op: "add", value: 1 }]
      : [{ variableKey: "heat", op: "add", value: 2 }],
  };
}

describe("buildRoomState: game state", () => {
  it("starts from the template's initial values with a forecast", () => {
    const state = build(persisted([sceneStarted]));
    expect(state.variables).toEqual({ heat: 6, evidence: 0 });
    expect(state.forecast?.leadingKey).toBe("exposed");
    expect(state.forecast?.fallbackKey).toBe("lost");
    expect(state.journal.map((entry) => entry.kind)).toEqual(["scene_started"]);
  });

  it("applies outcome effects, records applied outcomes and marks limits", () => {
    const state = build(persisted([sceneStarted, outcome("out-failure")]));
    expect(state.variables.heat).toBe(6);
    expect(state.appliedOutcomes).toEqual([
      { eventId: "e2", sceneKey: "terminal", group: "roll", outcomeId: "out-failure" },
    ]);
    const entry = state.journal.find((item) => item.kind === "outcome_applied");
    expect(entry).toMatchObject({ atLimit: ["heat"], undone: false, labelEn: "Failure" });
  });

  it("undo rebuilds without the undone event and keeps it in the journal", () => {
    const state = build(
      persisted([
        sceneStarted,
        outcome("out-success"),
        { type: "variable_adjusted", key: "evidence", value: 3, reason: "bonus" },
        { type: "event_undone", eventId: "e2" },
      ]),
    );
    // The adjustment sets an absolute value, so undoing the earlier outcome leaves it at 3.
    expect(state.variables.evidence).toBe(3);
    expect(state.appliedOutcomes).toEqual([]);
    const undone = state.journal.find((item) => item.eventId === "e2");
    expect(undone).toMatchObject({ kind: "outcome_applied", undone: true });
    expect(state.journal.at(-1)).toMatchObject({ kind: "event_undone", targetEventId: "e2" });
  });

  it("undoing a clamped outcome restores the exact previous value", () => {
    const state = build(
      persisted([
        sceneStarted,
        { type: "variable_adjusted", key: "heat", value: 5 },
        outcome("out-failure"),
        { type: "event_undone", eventId: "e3" },
      ]),
    );
    expect(state.variables.heat).toBe(5);
  });

  it("matches a replay of the same events without the undone one", () => {
    const withUndo = build(
      persisted([sceneStarted, outcome("out-success"), { type: "event_undone", eventId: "e2" }]),
    );
    const without = build(persisted([sceneStarted]));
    expect(withUndo.variables).toEqual(without.variables);
    expect(withUndo.forecast).toEqual(without.forecast);
  });

  it("tracks a check from request to verdict", () => {
    const requested = build(persisted([sceneStarted, { type: "check_requested", request }]));
    expect(requested.pendingCheck).toEqual(request);
    expect(requested.checkPrompt).toEqual({
      requestId: "r1",
      playerId: "p1",
      traitLabel: "Tech",
      dice: ["d20"],
    });

    const rolled = build(
      persisted([
        sceneStarted,
        { type: "check_requested", request },
        { type: "check_rolled", check: roll },
        {
          type: "check_verdict",
          verdict: { requestId: "r1", playerId: "p1", dice: [{ sides: 20, value: 10 }], success: true },
        },
      ]),
    );
    expect(rolled.pendingCheck).toBeNull();
    expect(rolled.checkPrompt).toBeNull();
    expect(rolled.lastCheck).toEqual(roll);
    expect(rolled.lastCheckEventId).toBe("e3");
    expect(rolled.lastVerdict?.success).toBe(true);
  });

  it("cancels a pending check and resets checks on the next scene", () => {
    const cancelled = build(
      persisted([sceneStarted, { type: "check_requested", request }, { type: "check_cancelled", requestId: "r1" }]),
    );
    expect(cancelled.pendingCheck).toBeNull();

    const nextScene = build(
      persisted([
        sceneStarted,
        { type: "check_requested", request },
        { ...sceneStarted, sceneKey: "next", sceneOrder: 2 } as RoomEventPayload,
      ]),
    );
    expect(nextScene.pendingCheck).toBeNull();
    expect(nextScene.lastVerdict).toBeNull();
  });

  it("hides the previous scene's transitions when the next scene starts", () => {
    const state = build(
      persisted([
        sceneStarted,
        { type: "narration_visibility", narrationId: "t1", kind: "transition", textRu: "т", textEn: "t", visible: true },
        { type: "narration_visibility", narrationId: "a1", kind: "alternative", textRu: "а", textEn: "a", visible: true },
        { ...sceneStarted, sceneKey: "next", sceneOrder: 2 } as RoomEventPayload,
      ]),
    );
    expect(state.narrations.map((item) => [item.narrationId, item.visible])).toEqual([
      ["t1", false],
      ["a1", true],
    ]);
  });

  it("keeps skipped groups for the active scene and clears them on the next one", () => {
    const skip = (group: string, skipped: boolean): RoomEventPayload => ({
      type: "group_skipped",
      sceneKey: "terminal",
      group,
      skipped,
    });
    const state = build(persisted([sceneStarted, skip("roll", true), skip("talk", true), skip("talk", false)]));
    expect(state.skippedGroups).toEqual(["roll"]);

    const next = build(
      persisted([sceneStarted, skip("roll", true), { ...sceneStarted, sceneKey: "next", sceneOrder: 2 } as RoomEventPayload]),
    );
    expect(next.skippedGroups).toEqual([]);
  });

  it("does not show a phone prompt when the host rolls", () => {
    const state = build(
      persisted([sceneStarted, { type: "check_requested", request: { ...request, rolledByHost: true } }]),
    );
    expect(state.checkPrompt).toBeNull();
  });

  it("keeps narrations, declared ending, preferences and the last notes snapshot", () => {
    const state = build(
      persisted([
        sceneStarted,
        { type: "narration_visibility", narrationId: "n1", kind: "transition", textRu: "т", textEn: "t", visible: true },
        { type: "narration_visibility", narrationId: "n1", kind: "transition", textRu: "т", textEn: "t", visible: false },
        { type: "ending_declared", endingKey: "lost", manual: true },
        { type: "host_preferences_updated", autoShowTransition: true },
        { type: "host_notes_updated", notes: { p1: [["a"]] } },
        { type: "host_notes_updated", notes: { p1: [["b"]] } },
      ]),
    );
    expect(state.narrations).toEqual([
      { narrationId: "n1", kind: "transition", textRu: "т", textEn: "t", visible: false },
    ]);
    expect(state.declaredEndingKey).toBe("lost");
    expect(state.autoShowTransition).toBe(true);
    expect(state.hostNotes).toEqual({ p1: [["b"]] });
  });

  it("ignores rows of removed legacy event types", () => {
    const legacy = { type: "roll_requested", request: {} } as unknown as RoomEventPayload;
    const state = build(persisted([sceneStarted, legacy]));
    expect(state.activeScene?.sceneKey).toBe("terminal");
  });
});
