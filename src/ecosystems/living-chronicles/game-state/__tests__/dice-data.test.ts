import { describe, expect, it } from "vitest";
import { coversHiddenDie, matchHiddenRow } from "../hidden-event";
import type { GameStateTemplate, HiddenRow } from "../types";
import { validateGameState } from "../validate";
import { validTemplate } from "./fixtures";

const row = (min: number, max: number, effects: HiddenRow["effects"] = []): HiddenRow => ({
  min,
  max,
  textRu: "",
  textEn: "",
  effects,
});

function diceTemplate(): GameStateTemplate {
  const template = validTemplate();
  template.skillTags = ["tech_skill", "medicine"];
  template.heroSlots[0].tags = ["tech_skill"];
  template.relations = [{ slotAId: "slot-doctor", slotBId: "slot-engineer", kind: "BOND" }];
  Object.assign(template.scenes[0].checks[0], { requiredTag: "medicine", favoredSlotId: "slot-doctor" });
  template.scenes[0].hiddenTable = [row(1, 6), row(7, 12, [{ variableKey: "heat", op: "add", value: -1 }])];
  return template;
}

describe("hidden event table", () => {
  it("covers 1..12 once, in any order", () => {
    expect(coversHiddenDie([row(7, 12), row(1, 6)])).toBe(true);
    expect(coversHiddenDie([row(1, 6), row(8, 12)])).toBe(false);
    expect(coversHiddenDie([row(1, 7), row(7, 12)])).toBe(false);
    expect(coversHiddenDie([])).toBe(false);
  });

  it("finds the row for a value", () => {
    expect(matchHiddenRow([row(1, 6), row(8, 12)], 9)).toBe(1);
    expect(matchHiddenRow([row(1, 6), row(8, 12)], 7)).toBeNull();
  });
});

describe("validateGameState with dice roles", () => {
  it("accepts a valid template", () => {
    expect(validateGameState(diceTemplate()).errors).toEqual([]);
  });

  it.each<[string, (template: GameStateTemplate) => void]>([
    ["tag_key_invalid", (t) => t.skillTags?.push("Bad Key")],
    ["tag_key_duplicate", (t) => t.skillTags?.push("medicine")],
    ["unknown_tag", (t) => t.heroSlots[0].tags?.push("magic")],
    ["unknown_tag", (t) => (t.scenes[0].checks[0].requiredTag = "magic")],
    ["unknown_hero_slot", (t) => (t.scenes[0].checks[0].favoredSlotId = "gone")],
    ["relation_invalid", (t) => (t.relations![0].slotAId = "slot-engineer")],
    ["relation_duplicate", (t) => t.relations?.push({ slotAId: "slot-engineer", slotBId: "slot-doctor", kind: "CONFLICT" })],
    ["hidden_rows_invalid", (t) => t.scenes[0].hiddenTable?.pop()],
    ["hidden_effect_invalid", (t) => (t.scenes[0].hiddenTable![1].effects[0].value = -2)],
  ])("reports %s", (code, mutate) => {
    const template = diceTemplate();
    mutate(template);
    expect(validateGameState(template).errors.map((issue) => issue.code)).toContain(code);
  });
});
