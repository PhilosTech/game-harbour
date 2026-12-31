import { describe, expect, it } from "vitest";
import type { CheckRequestDraft } from "../room-host-action-schema";
import { parseHostAction } from "../room-host-action-schema";
import { planPlayerCheckRoll } from "../room-checks";
import { planHostAction, type HostActionContext } from "../room-host-actions";
import type { RoomEventPayload } from "../room-events";
import { listPersonalEndings } from "../room-outcomes";
import { build, game, persisted, sceneStarted } from "./fixtures";

/** rng value that makes the die land on `natural`. */
function rngFor(natural: number, sides = 20): () => number {
  return () => (natural - 0.5) / sides;
}

function context(natural = 10): HostActionContext {
  return { newId: () => "req-1", rng: rngFor(natural) };
}

const draft: CheckRequestDraft = {
  sceneKey: "terminal",
  checkId: "check-tech",
  group: null,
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

function eventsOf(result: ReturnType<typeof planHostAction>): RoomEventPayload[] {
  if (!result.ok) throw new Error(result.error);
  return result.events;
}

describe("parseHostAction", () => {
  it("rejects server-only and unknown events", () => {
    expect(parseHostAction({ type: "check_rolled", check: {} }).ok).toBe(false);
    expect(parseHostAction({ type: "check_verdict", verdict: {} }).ok).toBe(false);
    expect(parseHostAction({ type: "player_joined", player: {} }).ok).toBe(false);
    expect(parseHostAction({ type: "roll_requested" }).ok).toBe(false);
  });

  it("rejects malformed payloads", () => {
    expect(parseHostAction({ type: "check_requested", request: { ...draft, sides: "20" } }).ok).toBe(false);
    expect(parseHostAction({ type: "host_notes_updated", notes: { p1: "text" } }).ok).toBe(false);
  });
});

describe("check request flow", () => {
  const active = build(persisted([sceneStarted]));

  it("host request fills the group from the template and assigns an id", () => {
    const [event] = eventsOf(planHostAction({ type: "check_requested", request: draft }, active, context()));
    expect(event).toMatchObject({ type: "check_requested", request: { requestId: "req-1", group: "roll" } });
  });

  it("player rolls with their own stats; the server emits check_rolled and check_verdict", () => {
    const events = eventsOf(
      planHostAction(
        { type: "check_requested", request: { ...draft, helperPlayerIds: ["p2", "p1"] } },
        active,
        context(),
      ),
    );
    const requested = build(persisted([sceneStarted, ...events]));
    expect(requested.checkPrompt?.playerId).toBe("p1");

    expect(planPlayerCheckRoll(requested, "p2", "req-1", rngFor(10)).ok).toBe(false);
    expect(planPlayerCheckRoll(requested, "p1", "other", rngFor(10)).ok).toBe(false);

    const result = planPlayerCheckRoll(requested, "p1", "req-1", rngFor(7));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const [rolled, verdict] = result.events;
    // d20 7 + tech 3 + help 2 = 12 vs DC 12.
    expect(rolled).toMatchObject({
      type: "check_rolled",
      check: { natural: 7, traitValue: 3, helpBonus: 2, modifier: 5, total: 12, success: true, suggestedOutcomeId: "out-success" },
    });
    expect(verdict).toEqual({
      type: "check_verdict",
      verdict: { requestId: "req-1", playerId: "p1", dice: [{ sides: 20, value: 7 }], success: true },
    });
  });

  it("host rolls for the player immediately and replaces a pending request", () => {
    const pending = build(
      persisted([sceneStarted, ...eventsOf(planHostAction({ type: "check_requested", request: draft }, active, context()))]),
    );
    const events = eventsOf(
      planHostAction(
        { type: "check_requested", request: { ...draft, rolledByHost: true, weaknessActive: true } },
        pending,
        { newId: () => "req-2", rng: rngFor(10) },
      ),
    );
    expect(events.map((event) => event.type)).toEqual(["check_cancelled", "check_requested", "check_rolled", "check_verdict", "outcome_applied"]);
    expect(events[2]).toMatchObject({ check: { total: 10, weaknessPenalty: 3, success: false } });
  });

  it("one settled way closes the other ways of its task", () => {
    const base = build(persisted([sceneStarted]));
    const [scene] = base.game.scenes.filter((item) => item.sceneKey === "terminal");
    const [check] = scene.checks;
    const other = { ...scene.outcomes[0], id: "out-other", group: "other", match: null };
    const state = {
      ...base,
      game: {
        ...base.game,
        scenes: base.game.scenes.map((item) =>
          item === scene
            ? {
                ...scene,
                checks: [{ ...check, taskKey: "fix" }, { ...check, id: "check-other", group: "other", taskKey: "fix" }],
                outcomes: [...scene.outcomes, other],
              }
            : item,
        ),
      },
      appliedOutcomes: [{ eventId: "e", sceneKey: "terminal", group: "other", outcomeId: "out-other" }],
    };
    const events = eventsOf(
      planHostAction({ type: "check_requested", request: { ...draft, rolledByHost: true } }, state, context()),
    );
    expect(events.map((event) => event.type)).not.toContain("outcome_applied");
  });

  it("rejects checks for unknown players, inactive scenes and wrong dice", () => {
    expect(planHostAction({ type: "check_requested", request: { ...draft, playerId: "ghost" } }, active, context()).ok).toBe(false);
    expect(planHostAction({ type: "check_requested", request: { ...draft, sceneKey: "other" } }, active, context()).ok).toBe(false);
    expect(planHostAction({ type: "check_requested", request: { ...draft, checkId: null, sides: 12 } }, active, context()).ok).toBe(false);
  });

  it("normalises a free SCALE check: no trait, DC, weakness or helpers", () => {
    const [event] = eventsOf(
      planHostAction(
        { type: "check_requested", request: { ...draft, checkId: null, sides: 6, helperPlayerIds: ["p2"], weaknessActive: true } },
        active,
        context(),
      ),
    );
    expect(event).toMatchObject({
      request: { sides: 6, dc: null, traitKey: null, traitLabel: null, helperPlayerIds: [], weaknessActive: false, group: null },
    });
  });
});

describe("outcomes and manual changes", () => {
  const active = build(persisted([sceneStarted]));

  it("copies label and effects from the template", () => {
    const [event] = eventsOf(planHostAction({ type: "outcome_applied", sceneKey: "terminal", outcomeId: "out-success" }, active, context()));
    expect(event).toEqual({
      type: "outcome_applied",
      sceneKey: "terminal",
      outcomeId: "out-success",
      group: "roll",
      labelRu: "Успех",
      labelEn: "Success",
      effects: [{ variableKey: "evidence", op: "add", value: 1 }],
    });
  });

  it("allows one outcome per group until it is undone", () => {
    const appliedEvents = [
      sceneStarted,
      ...eventsOf(planHostAction({ type: "outcome_applied", sceneKey: "terminal", outcomeId: "out-success" }, active, context())),
    ];
    const applied = build(persisted(appliedEvents));
    const second = { type: "outcome_applied" as const, sceneKey: "terminal", outcomeId: "out-failure" };
    expect(planHostAction(second, applied, context()).ok).toBe(false);

    const undo = eventsOf(planHostAction({ type: "event_undone", eventId: "e2" }, applied, context()));
    const afterUndo = build(persisted([...appliedEvents, ...undo]));
    expect(afterUndo.variables.evidence).toBe(0);
    expect(planHostAction(second, afterUndo, context()).ok).toBe(true);
    expect(planHostAction({ type: "event_undone", eventId: "e2" }, afterUndo, context()).ok).toBe(false);
  });

  it("shows the transition with the outcome only when auto-show is on and there is text", () => {
    const withText = {
      ...active,
      game: {
        ...active.game,
        scenes: active.game.scenes.map((scene) => ({
          ...scene,
          outcomes: scene.outcomes.map((item) => ({ ...item, textRu: "Дверь открыта" })),
        })),
      },
    };
    const apply = { type: "outcome_applied" as const, sceneKey: "terminal", outcomeId: "out-success" };
    expect(eventsOf(planHostAction(apply, withText, context()))).toHaveLength(1);
    expect(eventsOf(planHostAction(apply, { ...active, autoShowTransition: true }, context()))).toHaveLength(1);

    const [, narration] = eventsOf(planHostAction(apply, { ...withText, autoShowTransition: true }, context()));
    expect(narration).toEqual({
      type: "narration_visibility",
      narrationId: "transition:terminal:out-success",
      kind: "transition",
      textRu: "Дверь открыта",
      textEn: "",
      visible: true,
    });
  });

  it("keeps personal endings for the finale", () => {
    const withPersonal = {
      ...game,
      scenes: game.scenes.map((scene) => ({
        ...scene,
        hasPersonalEndings: true,
        checks: scene.checks.map((check) => ({ ...check, heroSlotId: "slot-engineer" })),
        outcomes: scene.outcomes.map((item) => ({ ...item, textRu: `Финал ${item.id}` })),
      })),
    };
    const before = { ...active, game: withPersonal, autoShowTransition: true };
    const events = eventsOf(
      planHostAction({ type: "outcome_applied", sceneKey: "terminal", outcomeId: "out-success" }, before, context()),
    );
    expect(events.map((event) => event.type)).toEqual(["outcome_applied"]);
    expect(listPersonalEndings(before)).toEqual([]);

    const after = { ...build(persisted([sceneStarted, ...events])), game: withPersonal };
    expect(listPersonalEndings(after)).toMatchObject([
      { narrationId: "personal:terminal:out-success", heroSlotId: "slot-engineer", outcome: { id: "out-success" } },
    ]);
    expect(listPersonalEndings({ ...after, game })).toEqual([]);
  });

  it("validates manual variable values against the definition", () => {
    expect(planHostAction({ type: "variable_adjusted", key: "heat", value: 4 }, active, context()).ok).toBe(true);
    expect(planHostAction({ type: "variable_adjusted", key: "heat", value: 9 }, active, context()).ok).toBe(false);
    expect(planHostAction({ type: "variable_adjusted", key: "heat", value: true }, active, context()).ok).toBe(false);
    expect(planHostAction({ type: "variable_adjusted", key: "missing", value: 1 }, active, context()).ok).toBe(false);
  });

  it("rejects unknown endings and game actions outside an active game", () => {
    expect(planHostAction({ type: "ending_declared", endingKey: "nope", manual: true }, active, context()).ok).toBe(false);
    const lobby = { ...active, phase: "LOBBY" as const };
    expect(planHostAction({ type: "outcome_applied", sceneKey: "terminal", outcomeId: "out-success" }, lobby, context()).ok).toBe(false);
    expect(planHostAction({ type: "host_notes_updated", notes: {} }, lobby, context()).ok).toBe(true);
  });
});
