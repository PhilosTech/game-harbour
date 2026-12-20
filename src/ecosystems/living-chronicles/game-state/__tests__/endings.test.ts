import { describe, expect, it } from "vitest";
import { evaluateEndings, resolveFinalEnding } from "../endings";
import type { EndingDefinition } from "../types";
import { endings } from "./fixtures";

describe("evaluateEndings (mid-game forecast)", () => {
  it("the leading ending is the first fully satisfied one by priority", () => {
    const forecast = evaluateEndings(endings, { heat: 4, evidence: 2, fuel: "relay", trusted: false });
    expect(forecast.leadingKey).toBe("a_exposed");
  });

  it("among satisfied endings priority wins", () => {
    const both: EndingDefinition[] = [
      { key: "second", order: 1, isFallback: false, conditions: [] },
      { key: "first", order: 0, isFallback: false, conditions: [{ variableKey: "heat", op: "gte", value: 1 }] },
    ];
    expect(evaluateEndings(both, { heat: 4 }).leadingKey).toBe("first");
  });

  it("shows what is missing as distance: counter delta and choice target", () => {
    const forecast = evaluateEndings(endings, { heat: 4, evidence: 1, fuel: "none", trusted: false });
    const a = forecast.endings.find((ending) => ending.key === "a_exposed");
    expect(a?.satisfied).toBe(false);
    expect(a?.missing.map(({ condition, delta, distance }) => ({ key: condition.variableKey, delta, distance }))).toEqual(
      [
        { key: "evidence", delta: 1, distance: 1 },
        { key: "fuel", delta: null, distance: 1 },
      ],
    );
    expect(a?.distance).toBe(2);
  });

  it("without a satisfied ending the closest one leads (counter gaps + unmet flags/choices)", () => {
    // a: evidence +2 and fuel -> 3; b: heat +1 and fuel -> 2
    const forecast = evaluateEndings(endings, { heat: 2, evidence: 0, fuel: "none", trusted: false });
    expect(forecast.endings.map((ending) => [ending.key, ending.distance])).toEqual([
      ["a_exposed", 3],
      ["b_survived", 2],
    ]);
    expect(forecast.leadingKey).toBe("b_survived");
  });

  it("a tie in distance is broken by priority", () => {
    const forecast = evaluateEndings(endings, { heat: 2, evidence: 1, fuel: "none", trusted: false });
    expect(forecast.endings.map((ending) => ending.distance)).toEqual([2, 2]);
    expect(forecast.leadingKey).toBe("a_exposed");
  });

  it("gives signed deltas for every counter operator", () => {
    const single = (key: string, op: EndingDefinition["conditions"][number]["op"], value: number, order: number) => ({
      key,
      order,
      isFallback: false,
      conditions: [{ variableKey: "heat", op, value }],
    });
    const ops: EndingDefinition[] = [
      single("gt", "gt", 4, 0),
      single("lte", "lte", 1, 1),
      single("lt", "lt", 1, 2),
      single("eq", "eq", 5, 3),
      single("neq", "neq", 3, 4),
    ];
    const deltas = evaluateEndings(ops, { heat: 3 }).endings.map((ending) => [
      ending.key,
      ending.missing[0]?.delta,
      ending.distance,
    ]);
    expect(deltas).toEqual([
      ["gt", 2, 2],
      ["lte", -2, 2],
      ["lt", -3, 3],
      ["eq", 2, 2],
      ["neq", null, 1],
    ]);
  });

  it("excludes the fallback from the race and reports it separately", () => {
    const forecast = evaluateEndings(endings, { heat: 0, evidence: 0, fuel: "none", trusted: false });
    expect(forecast.endings.map((ending) => ending.key)).toEqual(["a_exposed", "b_survived"]);
    expect(forecast.fallbackKey).toBe("c_lost");
    expect(forecast.leadingKey).not.toBe("c_lost");
  });

  it("a game without endings has no forecast", () => {
    expect(evaluateEndings([], {})).toEqual({ leadingKey: null, endings: [], fallbackKey: null });
  });
});

describe("resolveFinalEnding", () => {
  it("picks the first fully satisfied ending by priority", () => {
    expect(resolveFinalEnding(endings, { heat: 5, evidence: 3, fuel: "relay", trusted: true })?.key).toBe("a_exposed");
  });

  it("uses order, not array position", () => {
    const reversed = [...endings].reverse();
    expect(resolveFinalEnding(reversed, { heat: 5, evidence: 3, fuel: "heating" })?.key).toBe("b_survived");
  });

  it("falls back only when nothing else is fully satisfied", () => {
    expect(resolveFinalEnding(endings, { heat: 5, evidence: 1, fuel: "relay" })?.key).toBe("c_lost");
  });

  it("the fallback never beats a satisfied ending, even with a higher priority", () => {
    const fallbackFirst = endings.map((ending) => (ending.isFallback ? { ...ending, order: -1 } : ending));
    expect(resolveFinalEnding(fallbackFirst, { heat: 5, evidence: 0, fuel: "heating" })?.key).toBe("b_survived");
  });

  it("returns null when there are no endings", () => {
    expect(resolveFinalEnding([], {})).toBeNull();
  });
});
