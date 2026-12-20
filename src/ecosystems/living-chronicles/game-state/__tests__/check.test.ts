import { describe, expect, it } from "vitest";
import {
  buildCheckRoll,
  buildGroupRollParticipants,
  computeCheck,
  resolveTraitValue,
  rollPlannedDice,
  toCheckVerdict,
  toPlayerCheckPrompt,
  type ComputeCheckInput,
} from "../check";
import { SKILL_DCS } from "../constants";
import type { CheckRequest } from "../types";
import { validTemplate } from "./fixtures";

const skill = (overrides: Partial<ComputeCheckInput> = {}): ComputeCheckInput => ({
  mode: "SKILL",
  sides: 20,
  natural: 10,
  traitValue: 0,
  helperCount: 0,
  weaknessActive: false,
  weaknessValue: 3,
  dc: 12,
  ...overrides,
});

/** Percentage of d20 faces that succeed with a flat bonus (negative = active weakness). */
function chance(bonus: number, dc: number): number {
  let wins = 0;
  for (let natural = 1; natural <= 20; natural += 1) {
    const input = skill({
      natural,
      dc,
      traitValue: Math.max(bonus, 0),
      weaknessActive: bonus < 0,
      weaknessValue: Math.max(-bonus, 0),
    });
    if (computeCheck(input).success) wins += 1;
  }
  return wins * 5;
}

const hostRequest = (overrides: Partial<CheckRequest> = {}): CheckRequest => ({
  requestId: "r1",
  sceneKey: "terminal",
  checkId: "c1",
  group: "roll",
  playerId: "p1",
  isGroupRoll: false,
  helperPlayerIds: [],
  traitKey: "languages",
  traitLabel: "Languages",
  sides: 20,
  dc: 12,
  weaknessActive: false,
  rolledByHost: false,
  ...overrides,
});

const noTraits = { slotKey: null, strengthValue: 5, traits: {} };

describe("computeCheck (SKILL)", () => {
  it("total = die + trait + help - weakness", () => {
    const result = computeCheck(skill({ natural: 9, traitValue: 5, helperCount: 1, weaknessActive: true }));
    expect(result).toMatchObject({ traitValue: 5, helpBonus: 2, weaknessPenalty: 3, modifier: 4, total: 13 });
  });

  it("succeeds when the total meets the DC exactly", () => {
    expect(computeCheck(skill({ natural: 12 })).success).toBe(true);
    expect(computeCheck(skill({ natural: 11 })).success).toBe(false);
  });

  it("help bonus is +2 once, however many players help", () => {
    expect(computeCheck(skill({ helperCount: 0 })).helpBonus).toBe(0);
    expect(computeCheck(skill({ helperCount: 1 })).helpBonus).toBe(2);
    expect(computeCheck(skill({ helperCount: 3 })).helpBonus).toBe(2);
  });

  it("weakness counts only when the host marked it active", () => {
    expect(computeCheck(skill({ weaknessActive: false })).weaknessPenalty).toBe(0);
    expect(computeCheck(skill({ weaknessActive: true })).weaknessPenalty).toBe(3);
  });

  it("natural 20 always succeeds, even below the DC", () => {
    const result = computeCheck(skill({ natural: 20, weaknessActive: true, weaknessValue: 5, dc: 18 }));
    expect(result.total).toBeLessThan(18);
    expect(result.success).toBe(true);
  });

  it("natural 1 always fails, even above the DC", () => {
    const result = computeCheck(skill({ natural: 1, traitValue: 5, helperCount: 1, dc: 8 }));
    expect(result.total).toBeGreaterThanOrEqual(8);
    expect(result.success).toBe(false);
  });

  it("a free roll without DC has no verdict", () => {
    expect(computeCheck(skill({ natural: 20, dc: null })).success).toBeNull();
  });

  it("rejects a natural value outside the die", () => {
    expect(() => computeCheck(skill({ natural: 0 }))).toThrow(RangeError);
    expect(() => computeCheck(skill({ natural: 21 }))).toThrow(RangeError);
  });
});

describe("DC table (2.5): chance of d20 + bonus >= DC with the 1/20 rule", () => {
  const table: Record<number, [plain: number, strength: number, weakness: number]> = {
    8: [65, 90, 50],
    12: [45, 70, 30],
    15: [30, 55, 15],
    18: [15, 40, 5],
  };

  it.each(SKILL_DCS.map((dc) => [dc, ...table[dc]] as const))(
    "DC %i: no bonus %i%%, strength +5 %i%%, weakness -3 %i%%",
    (dc, plain, strength, weakness) => {
      expect(chance(0, dc)).toBe(plain);
      expect(chance(5, dc)).toBe(strength);
      expect(chance(-3, dc)).toBe(weakness);
    },
  );

  it("chance never drops below 5% or rises above 95%", () => {
    expect(chance(-20, 18)).toBe(5);
    expect(chance(30, 8)).toBe(95);
  });
});

describe("computeCheck (SCALE)", () => {
  it("is the bare die: no trait, help or weakness, and no verdict", () => {
    const result = computeCheck({
      mode: "SCALE",
      sides: 6,
      natural: 4,
      traitValue: 5,
      helperCount: 2,
      weaknessActive: true,
      weaknessValue: 3,
      dc: null,
    });
    expect(result).toEqual({
      traitValue: 0,
      helpBonus: 0,
      weaknessPenalty: 0,
      modifier: 0,
      natural: 4,
      total: 4,
      success: null,
    });
  });
});

describe("resolveTraitValue", () => {
  const engineer = { slotKey: "engineer", strengthValue: 5, traits: { tech: 2, languages: 1 } };

  it("reads a general trait from the hero's rolled stats", () => {
    expect(resolveTraitValue("tech", engineer)).toBe(2);
  });

  it("gives the strength bonus only to the matching role", () => {
    expect(resolveTraitValue("strength:engineer", engineer)).toBe(5);
    expect(resolveTraitValue("strength:doctor", engineer)).toBe(0);
  });

  it("a hero without the trait gets 0", () => {
    expect(resolveTraitValue("survival", engineer)).toBe(0);
    expect(resolveTraitValue(null, engineer)).toBe(0);
  });
});

describe("group roll", () => {
  it("the leader rolls, everyone else becomes a helper", () => {
    expect(buildGroupRollParticipants("p1", ["p1", "p2", "p3", "p2"])).toEqual({
      playerId: "p1",
      helperPlayerIds: ["p2", "p3"],
    });
  });

  it("uses the leader's trait and caps the help bonus at +2", () => {
    const request = hostRequest({
      ...buildGroupRollParticipants("p1", ["p1", "p2", "p3", "p4"]),
      isGroupRoll: true,
    });
    const roll = buildCheckRoll({
      request,
      natural: 7,
      hero: { slotKey: "engineer", strengthValue: 5, traits: { languages: 3 } },
      weaknessValue: 3,
      outcomes: validTemplate().scenes[0].outcomes,
    });
    expect(roll).toMatchObject({
      traitValue: 3,
      helpBonus: 2,
      modifier: 5,
      total: 12,
      success: true,
      suggestedOutcomeId: "o1",
    });
  });

  it("the roller listed as their own helper gives no help bonus", () => {
    const request = hostRequest({ checkId: null, group: null, helperPlayerIds: ["p1"], rolledByHost: true });
    const roll = buildCheckRoll({ request, natural: 5, hero: noTraits, weaknessValue: 3, outcomes: [] });
    expect(roll.helpBonus).toBe(0);
    expect(roll.suggestedOutcomeId).toBeNull();
  });
});

describe("what players see", () => {
  const scaleRequest = hostRequest({
    requestId: "r2",
    checkId: "c2",
    group: "storm",
    playerId: "p2",
    traitKey: null,
    traitLabel: null,
    sides: 6,
    dc: null,
  });

  it("a SCALE roll suggests by range; the verdict carries only the die", () => {
    const roll = buildCheckRoll({
      request: scaleRequest,
      natural: 2,
      hero: noTraits,
      weaknessValue: 3,
      outcomes: validTemplate().scenes[0].outcomes,
    });
    expect(roll).toMatchObject({ success: null, traitLabel: null, total: 2, suggestedOutcomeId: "o3" });
    expect(toCheckVerdict(roll)).toEqual({
      requestId: "r2",
      playerId: "p2",
      dice: [{ sides: 6, value: 2 }],
      success: null,
    });
  });

  it("a SKILL verdict has the d20 face and success, no total or DC", () => {
    const roll = buildCheckRoll({ request: hostRequest(), natural: 15, hero: noTraits, weaknessValue: 3, outcomes: [] });
    expect(toCheckVerdict(roll)).toEqual({
      requestId: "r1",
      playerId: "p1",
      dice: [{ sides: 20, value: 15 }],
      success: true,
    });
  });

  it("the player prompt lists only the dice, no DC or bonuses", () => {
    expect(toPlayerCheckPrompt(hostRequest({ dc: 15 }))).toEqual({
      requestId: "r1",
      playerId: "p1",
      traitLabel: "Languages",
      dice: ["d20"],
    });
    expect(toPlayerCheckPrompt(scaleRequest).dice).toEqual(["d6"]);
  });
});

describe("rollPlannedDice", () => {
  it("maps an injected RNG onto 1..sides", () => {
    const values = [0, 0.999999, 0.5];
    let index = 0;
    const rolled = rollPlannedDice(
      [
        { role: "main", sides: 20 },
        { role: "main", sides: 20 },
        { role: "scale", sides: 6 },
      ],
      () => values[index++],
    );
    expect(rolled.map((die) => die.value)).toEqual([1, 20, 4]);
  });
});
