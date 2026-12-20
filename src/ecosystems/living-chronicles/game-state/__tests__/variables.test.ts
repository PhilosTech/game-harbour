import { describe, expect, it } from "vitest";
import type { Effect } from "../types";
import { applyEffects, initialVariables, replayVariables } from "../variables";
import { definitions } from "./fixtures";

const start = initialVariables(definitions);

describe("initialVariables", () => {
  it("starts every variable from its template initial value", () => {
    expect(start).toEqual({ heat: 6, evidence: 0, fuel: "none", trusted: false });
  });
});

describe("applyEffects", () => {
  it("adds to a counter", () => {
    const result = applyEffects(start, [{ variableKey: "heat", op: "add", value: -2 }], definitions);
    expect(result.values.heat).toBe(4);
    expect(result.atLimit).toEqual([]);
  });

  it("does not mutate the input values", () => {
    applyEffects(start, [{ variableKey: "heat", op: "add", value: -2 }], definitions);
    expect(start.heat).toBe(6);
  });

  it("clamps a counter at max and marks it as at limit", () => {
    const result = applyEffects(start, [{ variableKey: "heat", op: "add", value: 1 }], definitions);
    expect(result.values.heat).toBe(6);
    expect(result.atLimit).toEqual(["heat"]);
  });

  it("clamps a counter at min and marks it as at limit", () => {
    const result = applyEffects({ ...start, heat: 1 }, [{ variableKey: "heat", op: "add", value: -3 }], definitions);
    expect(result.values.heat).toBe(0);
    expect(result.atLimit).toEqual(["heat"]);
  });

  it("reaching a limit exactly is not marked; only a cut change is", () => {
    const result = applyEffects({ ...start, heat: 1 }, [{ variableKey: "heat", op: "add", value: -1 }], definitions);
    expect(result.values.heat).toBe(0);
    expect(result.atLimit).toEqual([]);
  });

  it("clamps a set on a counter outside its range", () => {
    const result = applyEffects(start, [{ variableKey: "evidence", op: "set", value: 9 }], definitions);
    expect(result.values.evidence).toBe(3);
    expect(result.atLimit).toEqual(["evidence"]);
  });

  it("sets a flag and a choice", () => {
    const result = applyEffects(
      start,
      [
        { variableKey: "trusted", op: "set", value: true },
        { variableKey: "fuel", op: "set", value: "relay" },
      ],
      definitions,
    );
    expect(result.values).toMatchObject({ trusted: true, fuel: "relay" });
  });

  it("applies effects in order", () => {
    const result = applyEffects(
      start,
      [
        { variableKey: "evidence", op: "set", value: 2 },
        { variableKey: "evidence", op: "add", value: 1 },
      ],
      definitions,
    );
    expect(result.values.evidence).toBe(3);
  });

  it("add on a FLAG or CHOICE is invalid and skipped", () => {
    const effects: Effect[] = [
      { variableKey: "trusted", op: "add", value: 1 },
      { variableKey: "fuel", op: "add", value: 1 },
    ];
    const result = applyEffects(start, effects, definitions);
    expect(result.values).toEqual(start);
    expect(result.ignored).toEqual(effects);
  });

  it("skips a set outside the CHOICE list, a non-boolean FLAG and an unknown variable", () => {
    const result = applyEffects(
      start,
      [
        { variableKey: "fuel", op: "set", value: "diesel" },
        { variableKey: "trusted", op: "set", value: "yes" },
        { variableKey: "ghost", op: "add", value: 1 },
      ],
      definitions,
    );
    expect(result.values).toEqual(start);
    expect(result.ignored).toHaveLength(3);
  });

  it("a missing current value falls back to the initial value", () => {
    const result = applyEffects({}, [{ variableKey: "heat", op: "add", value: -1 }], definitions);
    expect(result.values.heat).toBe(5);
  });
});

describe("replayVariables (undo by rebuild)", () => {
  it("replays outcomes and manual adjustments from the initial values", () => {
    const state = replayVariables(definitions, [
      { eventId: "e1", type: "outcome_applied", effects: [{ variableKey: "heat", op: "add", value: -2 }] },
      { eventId: "e2", type: "variable_adjusted", key: "evidence", value: 2 },
    ]);
    expect(state.values).toMatchObject({ heat: 4, evidence: 2 });
  });

  it("skips an undone event instead of applying an inverse effect", () => {
    const state = replayVariables(definitions, [
      { eventId: "e1", type: "outcome_applied", effects: [{ variableKey: "heat", op: "add", value: -2 }] },
      { eventId: "e2", type: "outcome_applied", effects: [{ variableKey: "heat", op: "add", value: -1 }] },
      { eventId: "u1", type: "event_undone", targetEventId: "e1" },
    ]);
    expect(state.values.heat).toBe(5);
    expect(state.undoneEventIds).toEqual(["e1"]);
  });

  it("undoes a manual adjustment", () => {
    const state = replayVariables(definitions, [
      { eventId: "e1", type: "variable_adjusted", key: "heat", value: 2 },
      { eventId: "u1", type: "event_undone", targetEventId: "e1" },
    ]);
    expect(state.values.heat).toBe(6);
  });

  it("stays correct when the undone effect was clamped at a limit", () => {
    // heat 6 (max): +2 changes nothing, then -3 -> 3. An inverse "-2" undo would give 1.
    const state = replayVariables(definitions, [
      { eventId: "e1", type: "outcome_applied", effects: [{ variableKey: "heat", op: "add", value: 2 }] },
      { eventId: "e2", type: "outcome_applied", effects: [{ variableKey: "heat", op: "add", value: -3 }] },
      { eventId: "u1", type: "event_undone", targetEventId: "e1" },
    ]);
    expect(state.values.heat).toBe(3);
  });

  it("reports at-limit keys per event for the journal", () => {
    const state = replayVariables(definitions, [
      { eventId: "e1", type: "outcome_applied", effects: [{ variableKey: "heat", op: "add", value: 2 }] },
      { eventId: "e2", type: "outcome_applied", effects: [{ variableKey: "evidence", op: "add", value: 1 }] },
    ]);
    expect(state.atLimitByEvent).toEqual({ e1: ["heat"] });
  });
});
