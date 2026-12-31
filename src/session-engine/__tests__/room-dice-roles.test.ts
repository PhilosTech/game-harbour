import { describe, expect, it } from "vitest";
import { planPlayerCheckRoll } from "../room-checks";
import type { CheckRequestDraft } from "../room-host-action-schema";
import { planHostAction } from "../room-host-actions";
import { buildRoomState } from "../room-state";
import type { RoomGameData } from "../room-game";
import { game, persisted, players, sceneStarted } from "./fixtures";

const extended: RoomGameData = {
  ...game,
  level: "EXTENDED",
  heroSlots: [
    { id: "slot-engineer", key: "engineer", tags: [] },
    { id: "slot-doctor", key: "doctor", tags: [] },
  ],
  scenes: [{ ...game.scenes[0], isHazardous: true }],
};

const conflict = { slotAId: "slot-doctor", slotBId: "slot-engineer", kind: "CONFLICT" as const, noteRu: "", noteEn: "" };

const draft: CheckRequestDraft = {
  sceneKey: "terminal",
  checkId: "check-tech",
  group: null,
  playerId: "p1",
  isGroupRoll: false,
  helperPlayerIds: ["p2"],
  traitKey: "tech",
  traitLabel: "Tech",
  sides: 20,
  dc: 12,
  weaknessActive: false,
  rolledByHost: false,
};

const room = (data: RoomGameData, extra: Parameters<typeof persisted>[0] = []) =>
  buildRoomState("s1", "ROOM", "ACTIVE", players, persisted([sceneStarted, ...extra]), "", "", data);

const send = (data: RoomGameData, overrides: Partial<CheckRequestDraft> = {}) =>
  planHostAction({ type: "check_requested", request: { ...draft, ...overrides } }, room(data), {
    newId: () => "req-1",
    rng: () => 0.5,
  });

describe("checks with dice roles", () => {
  it("rolls every planned die on the server and shows only faces", () => {
    const requested = send(extended);
    if (!requested.ok) throw new Error(requested.error);
    const state = room(extended, requested.events);
    expect(state.checkPrompt?.dice).toEqual(["d20", "+d4", "-d6"]);

    const rolled = planPlayerCheckRoll(state, "p1", "req-1", () => 0.5);
    if (!rolled.ok) throw new Error(rolled.error);
    // d20 = 11, trait 3, d4 = 3, d6 = 4
    expect(rolled.events[0]).toMatchObject({ type: "check_rolled", check: { natural: 11, total: 13, success: true } });
    expect(rolled.events[1]).toMatchObject({
      type: "check_verdict",
      verdict: { dice: [{ role: "bonus", value: 3 }, { role: "hindrance", value: 4 }, { value: 11 }] },
    });
  });

  it("refuses help between heroes in conflict; a group roll just ignores it", () => {
    const data = { ...extended, relations: [conflict] };
    expect(send(data)).toMatchObject({ ok: false });
    expect(send(data, { isGroupRoll: true })).toMatchObject({
      ok: true,
      events: [{ request: { helperPlayerIds: [], modifiers: { bonus: null, helpBonus: 0 } } }],
    });
  });

  it("a game without a level keeps the flat rules", () => {
    const plain = send(game);
    if (!plain.ok) throw new Error(plain.error);
    expect(plain.events[0]).not.toHaveProperty("request.modifiers");
  });
});
