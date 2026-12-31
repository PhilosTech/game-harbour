import { describe, expect, it } from "vitest";
import { buildCheckRoll, toCheckVerdict, toPlayerCheckPrompt } from "../check";
import { SKILL_DCS } from "../constants";
import { planModifiers, relationBetween, resolveDiceConfig, type ModifierPlanInput } from "../dice-plan";
import type { CheckRequest, DifficultyLevel, HeroRelation, ModifierPlan } from "../types";

const engineer = { id: "s-eng", key: "engineer", tags: ["tech"] };
const relations: HeroRelation[] = [
  { slotAId: "s-eng", slotBId: "s-rival", kind: "CONFLICT" },
  { slotAId: "s-bond", slotBId: "s-eng", kind: "BOND" },
];

const plan = (level: DifficultyLevel, overrides: Partial<ModifierPlanInput> = {}) =>
  planModifiers({
    config: resolveDiceConfig(null, level),
    level,
    check: { traitKey: "languages" },
    roller: engineer,
    helperSlotIds: [],
    relations,
    isHazardous: false,
    ...overrides,
  });

const strength = { traitKey: "strength:engineer" };

describe("resolveDiceConfig", () => {
  it("keeps flat bonuses for a game without a level and config", () => {
    expect(resolveDiceConfig(null, null)).toBeNull();
    expect(plan("STANDARD", { config: null, helperSlotIds: ["s-doc"], isHazardous: true })).toBeNull();
  });

  it("never turns extended dice on at the standard level", () => {
    const all = { help: true, hindrance: true, strongBonus: true, hiddenEvent: true };
    expect(resolveDiceConfig(all, "STANDARD")).toEqual({ ...all, strongBonus: false, hiddenEvent: false });
    expect(resolveDiceConfig(null, "EXTENDED")).toEqual(all);
  });
});

describe("planModifiers", () => {
  it("a plain check rolls the d20 alone", () => {
    expect(plan("EXTENDED")).toEqual({ bonus: null, hindrance: null, helpBonus: 0, strengthAsDie: false });
  });

  it("help gives one d4 however many heroes help", () => {
    expect(plan("STANDARD", { helperSlotIds: ["s-doc", "s-pilot", null] })).toMatchObject({
      bonus: { sides: 4, reasons: ["help"] },
      helpBonus: 0,
    });
  });

  it("strength is flat on standard and a d8 on extended, with help on top as +1", () => {
    expect(plan("STANDARD", { check: strength })).toMatchObject({ bonus: null, strengthAsDie: false });
    expect(plan("EXTENDED", { check: strength, helperSlotIds: ["s-doc"] })).toMatchObject({
      bonus: { sides: 8, reasons: ["strength"] },
      helpBonus: 1,
      strengthAsDie: true,
    });
  });

  it("another role's strength gives nothing", () => {
    expect(plan("EXTENDED", { check: { traitKey: "strength:doctor" } })).toMatchObject({ bonus: null, strengthAsDie: false });
  });

  it("a bond helper gives a d8 on extended and a d4 on standard", () => {
    expect(plan("EXTENDED", { helperSlotIds: ["s-bond"] })?.bonus).toEqual({ sides: 8, reasons: ["bond"] });
    expect(plan("STANDARD", { helperSlotIds: ["s-bond"] })?.bonus).toEqual({ sides: 4, reasons: ["help"] });
  });

  it("a helper in conflict gives nothing on extended", () => {
    expect(plan("EXTENDED", { helperSlotIds: ["s-rival"] })).toMatchObject({ bonus: null, helpBonus: 0 });
  });

  it("a favoured role gets a d4 unless the check uses its strength", () => {
    const favored = { favoredSlotId: "s-eng" };
    expect(plan("STANDARD", { check: { traitKey: "languages", ...favored }, helperSlotIds: ["s-doc"] })).toMatchObject({
      bonus: { sides: 4, reasons: ["favored"] },
      helpBonus: 1,
    });
    expect(plan("STANDARD", { check: { ...strength, ...favored } })?.bonus).toBeNull();
  });

  it("several hindrances give one d6", () => {
    expect(plan("STANDARD", { check: { traitKey: null, requiredTag: "medicine" }, isHazardous: true })?.hindrance).toEqual({
      sides: 6,
      reasons: ["missing_tag", "hazard"],
    });
    expect(plan("STANDARD", { check: { traitKey: null, requiredTag: "tech" } })?.hindrance).toBeNull();
  });

  it("falls back to the flat help when the help die is off", () => {
    const config = { help: false, hindrance: false, strongBonus: false, hiddenEvent: false };
    expect(plan("STANDARD", { config, helperSlotIds: ["s-doc"], isHazardous: true })).toEqual({
      bonus: null,
      hindrance: null,
      helpBonus: 2,
      strengthAsDie: false,
    });
  });

  it("the host can add and remove dice within the level", () => {
    expect(plan("STANDARD", { override: { bonus: 4, hindrance: true } })).toMatchObject({
      bonus: { sides: 4, reasons: ["host"] },
      hindrance: { sides: 6, reasons: ["host"] },
    });
    expect(plan("STANDARD", { override: { bonus: 8 } })?.bonus).toBeNull();
    expect(plan("STANDARD", { helperSlotIds: ["s-doc"], isHazardous: true, override: { bonus: null, hindrance: false } })).toEqual(
      { bonus: null, hindrance: null, helpBonus: 0, strengthAsDie: false },
    );
  });
});

describe("relationBetween", () => {
  it("ignores the pair order and works on extended only", () => {
    expect(relationBetween(relations, "EXTENDED", "s-rival", "s-eng")?.kind).toBe("CONFLICT");
    expect(relationBetween(relations, "STANDARD", "s-rival", "s-eng")).toBeNull();
  });
});

const request = (modifiers: ModifierPlan, overrides: Partial<CheckRequest> = {}): CheckRequest => ({
  requestId: "r1",
  sceneKey: "s",
  checkId: null,
  group: null,
  playerId: "p1",
  isGroupRoll: false,
  helperPlayerIds: ["p2"],
  traitKey: "survival",
  traitLabel: "Survival",
  sides: 20,
  dc: 12,
  weaknessActive: false,
  rolledByHost: false,
  modifiers,
  ...overrides,
});

const hero = { slotKey: "engineer", strengthValue: 5, traits: { survival: 1 } };

describe("a roll with modifier dice", () => {
  const three: ModifierPlan = {
    bonus: { sides: 4, reasons: ["help"] },
    hindrance: { sides: 6, reasons: ["hazard"] },
    helpBonus: 0,
    strengthAsDie: false,
  };
  const modifierDice = [
    { role: "bonus" as const, sides: 4, value: 2 },
    { role: "hindrance" as const, sides: 6, value: 4 },
  ];

  it("adds the bonus, subtracts the hindrance and stacks weakness", () => {
    const base = { natural: 12, modifierDice, hero, weaknessValue: 3, outcomes: [] };
    expect(buildCheckRoll({ request: request(three), ...base })).toMatchObject({ total: 11, success: false, helpBonus: 0 });
    expect(buildCheckRoll({ request: request(three, { weaknessActive: true }), ...base }).total).toBe(8);
  });

  it("shows players the dice with the main one last, without numbers", () => {
    const roll = buildCheckRoll({ request: request(three), natural: 12, modifierDice, hero, weaknessValue: 3, outcomes: [] });
    expect(toCheckVerdict(roll).dice).toEqual([
      { role: "bonus", sides: 4, value: 2 },
      { role: "hindrance", sides: 6, value: 4 },
      { sides: 20, value: 12 },
    ]);
    expect(toPlayerCheckPrompt(request(three)).dice).toEqual(["d20", "+d4", "-d6"]);
  });

  it("the d8 replaces the flat strength; chances match the design table", () => {
    const strong: ModifierPlan = { bonus: { sides: 8, reasons: ["strength"] }, hindrance: null, helpBonus: 0, strengthAsDie: true };
    const chance = (dc: number) => {
      let wins = 0;
      for (let natural = 1; natural <= 20; natural += 1) {
        for (let value = 1; value <= 8; value += 1) {
          const roll = buildCheckRoll({
            request: request(strong, { traitKey: "strength:engineer", dc }),
            natural,
            modifierDice: [{ role: "bonus", sides: 8, value }],
            hero,
            weaknessValue: 3,
            outcomes: [],
          });
          if (roll.success) wins += 1;
        }
      }
      return (wins / 160) * 100;
    };
    const [dc8, ...rest] = SKILL_DCS.map(chance);
    expect(Math.round(dc8)).toBe(86);
    expect(rest).toEqual([67.5, 52.5, 37.5]);
  });

  it("refuses a planned die that was not rolled", () => {
    expect(() => buildCheckRoll({ request: request(three), natural: 5, hero, weaknessValue: 3, outcomes: [] })).toThrow(RangeError);
  });
});
