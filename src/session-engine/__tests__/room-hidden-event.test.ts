import { describe, expect, it } from "vitest";
import type { HiddenRow } from "@/ecosystems/living-chronicles/game-state";
import { HOST_ONLY_EVENT_TYPES, type RoomState } from "../room-events";
import type { RoomGameData } from "../room-game";
import { planHostAction, type PlannedHostAction } from "../room-host-actions";
import { sanitizeStateForPlayers } from "../room-sanitize";
import { buildRoomState } from "../room-state";
import { game, persisted, players, sceneStarted } from "./fixtures";

const table: HiddenRow[] = [
  { min: 1, max: 6, textRu: "тихо", textEn: "quiet night", effects: [] },
  { min: 7, max: 12, textRu: "буря", textEn: "storm hits", effects: [{ variableKey: "heat", op: "add", value: -1 }] },
];

const data: RoomGameData = { ...game, level: "EXTENDED", scenes: [{ ...game.scenes[0], hiddenTable: table }] };

/** Plays host actions one by one; `rng` 0.9 rolls 11, the second row. */
function play(actions: PlannedHostAction[], gameData: RoomGameData = data) {
  const events = persisted([sceneStarted]);
  const room = () => buildRoomState("s1", "ROOM", "ACTIVE", players, events, "", "", gameData);
  let error: string | null = null;
  for (const action of actions) {
    const plan = planHostAction(action, room(), { newId: () => "id", rng: () => 0.9 });
    if (!plan.ok) {
      error = plan.error;
      break;
    }
    events.push(...persisted(plan.events, events.length));
  }
  return { state: room(), error };
}

const roll: PlannedHostAction = { type: "hidden_rolled", sceneKey: "terminal" };
const apply: PlannedHostAction = { type: "hidden_applied", sceneKey: "terminal", rowIndex: 1 };
const appliedEntry = (state: RoomState) => state.journal.find((entry) => entry.kind === "hidden_applied");

describe("hidden event", () => {
  it("rolls on the server and applies the template row once per roll", () => {
    const rolled = play([roll]);
    expect(rolled.state.journal.at(-1)).toMatchObject({ kind: "hidden_rolled", value: 11, rowIndex: 1 });
    expect(rolled.state.variables.heat).toBe(6);

    const applied = play([roll, apply]);
    expect(applied.state.variables.heat).toBe(5);
    expect(appliedEntry(applied.state)).toMatchObject({ effects: table[1].effects, undone: false });
    expect(play([roll, apply, apply]).error).not.toBeNull();
    expect(play([roll, apply, roll, apply]).state.variables.heat).toBe(4);
  });

  it("needs a roll of that row in the current run of the active scene", () => {
    expect(play([apply]).error).not.toBeNull();
    expect(play([roll, { ...apply, rowIndex: 0 }]).error).not.toBeNull();
    expect(play([{ ...roll, sceneKey: "other" }]).error).not.toBeNull();
    const restarted = play([roll, { type: "scene_started", sceneKey: "terminal", sceneOrder: 1, text: "" }, apply]);
    expect(restarted.error).not.toBeNull();
  });

  it("is off on the standard level, when disabled and without a table", () => {
    const off = { help: true, hindrance: true, strongBonus: true, hiddenEvent: false };
    expect(play([roll], { ...data, level: "STANDARD" }).error).not.toBeNull();
    expect(play([roll], { ...data, diceConfig: off }).error).not.toBeNull();
    expect(play([roll], { ...game, level: "EXTENDED" }).error).not.toBeNull();
  });

  it("can be undone and applied again", () => {
    const { state } = play([roll, apply]);
    const eventId = appliedEntry(state)?.eventId ?? "";
    const undo: PlannedHostAction = { type: "event_undone", eventId };
    const undone = play([roll, apply, undo]);
    expect(undone.state.variables.heat).toBe(6);
    expect(appliedEntry(undone.state)).toMatchObject({ undone: true });
    expect(play([roll, apply, undo, apply]).state.variables.heat).toBe(5);
  });

  it("stays on the host side", () => {
    expect(HOST_ONLY_EVENT_TYPES.has("hidden_rolled")).toBe(true);
    expect(HOST_ONLY_EVENT_TYPES.has("hidden_applied")).toBe(true);
    const before = sanitizeStateForPlayers(play([]).state, "p1");
    expect(sanitizeStateForPlayers(play([roll]).state, "p1")).toEqual(before);
    const serialized = JSON.stringify(sanitizeStateForPlayers(play([roll, apply]).state, "p1"));
    for (const secret of ["hidden_", "storm hits", "rowIndex", "hiddenTable"]) {
      expect(serialized).not.toContain(secret);
    }
  });
});
