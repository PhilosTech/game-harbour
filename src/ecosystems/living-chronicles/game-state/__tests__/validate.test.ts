import { describe, expect, it } from "vitest";
import type { GameStateTemplate } from "../types";
import { validateGameState } from "../validate";
import { validTemplate } from "./fixtures";

function codes(template: GameStateTemplate) {
  const { errors, warnings } = validateGameState(template);
  return { errors: errors.map((issue) => issue.code), warnings: warnings.map((issue) => issue.code) };
}

function edit(change: (template: GameStateTemplate) => void): GameStateTemplate {
  const template = validTemplate();
  change(template);
  return template;
}

const scene = (template: GameStateTemplate) => template.scenes[0];

describe("validateGameState: errors", () => {
  it("accepts the reference template", () => {
    expect(validateGameState(validTemplate()).errors).toEqual([]);
  });

  it("accepts a game without variables, outcomes or endings", () => {
    const empty: GameStateTemplate = { level: null, variables: [], endings: [], traitKeys: [], heroSlots: [], scenes: [] };
    expect(validateGameState(empty)).toEqual({ errors: [], warnings: [] });
  });

  it("variables in effects and conditions must exist", () => {
    const template = edit((t) => {
      scene(t).outcomes[0].effects.push({ variableKey: "ghost", op: "add", value: 1 });
      t.endings[0].conditions.push({ variableKey: "ghost", op: "eq", value: 1 });
    });
    expect(codes(template).errors).toEqual(["unknown_variable", "unknown_variable"]);
  });

  it("add on a FLAG or CHOICE is invalid", () => {
    const template = edit((t) => {
      scene(t).outcomes[5].effects = [
        { variableKey: "trusted", op: "add", value: 1 },
        { variableKey: "fuel", op: "add", value: 1 },
      ];
    });
    expect(codes(template).errors).toEqual(["add_on_non_counter", "add_on_non_counter"]);
  });

  it("set must fit: counter in range, choice from the list, flag boolean", () => {
    const template = edit((t) => {
      scene(t).outcomes[5].effects = [
        { variableKey: "heat", op: "set", value: 7 },
        { variableKey: "fuel", op: "set", value: "diesel" },
        { variableKey: "trusted", op: "set", value: 1 },
      ];
    });
    expect(codes(template).errors).toEqual(["effect_value_invalid", "effect_value_invalid", "effect_value_invalid"]);
  });

  it("initial values must fit their variable", () => {
    const template = edit((t) => {
      t.variables[0].initialValue = 9;
      t.variables[2].initialValue = "diesel";
    });
    expect(codes(template).errors).toEqual(["initial_value_invalid", "initial_value_invalid"]);
  });

  it("variable keys are unique latin snake_case; counters need min <= max", () => {
    const template = edit((t) => {
      t.variables[1].key = "heat";
      t.variables[3].key = "Trust Level";
      t.variables[0].minValue = 7;
    });
    expect(codes(template).errors).toEqual(
      expect.arrayContaining(["variable_key_duplicate", "variable_key_invalid", "counter_range_invalid"]),
    );
  });

  it("ordering operators are only for counters; condition values must fit", () => {
    const template = edit((t) => {
      t.endings[0].conditions = [
        { variableKey: "fuel", op: "gte", value: "relay" },
        { variableKey: "evidence", op: "gte", value: 9 },
      ];
    });
    expect(codes(template).errors).toEqual(["condition_op_invalid", "condition_value_invalid"]);
  });

  it("SKILL uses only d20 and a DC from 8/12/15/18", () => {
    const template = edit((t) => {
      scene(t).checks[0].die = 12;
      scene(t).checks[0].dc = 10;
    });
    expect(codes(template).errors).toEqual(["skill_die_invalid", "skill_dc_invalid"]);
  });

  it("SCALE die follows the level: d6 standard (also without a level), d10 extended", () => {
    expect(codes(edit((t) => (t.level = "STANDARD"))).errors).toEqual([]);
    expect(codes(edit((t) => (t.level = "EXTENDED"))).errors).toEqual(["scale_die_invalid"]);
    const extended = edit((t) => {
      t.level = "EXTENDED";
      scene(t).checks[1].die = 10;
    });
    expect(codes(extended).errors).toEqual([]);
  });

  it("SCALE takes no trait and no DC", () => {
    const template = edit((t) => {
      scene(t).checks[1].traitKey = "tech";
    });
    expect(codes(template).errors).toEqual(["scale_has_bonus"]);
  });

  it("SCALE ranges must not overlap and must fit the die", () => {
    const overlap = edit((t) => {
      scene(t).outcomes[3].match = { min: 3, max: 6 };
    });
    expect(codes(overlap).errors).toEqual(["scale_ranges_overlap"]);
    const outside = edit((t) => {
      scene(t).outcomes[3].match = { min: 4, max: 7 };
    });
    expect(codes(outside).errors).toEqual(["outcome_match_invalid"]);
  });

  it("a success/failure match needs a SKILL check in its group, a range needs SCALE", () => {
    const template = edit((t) => {
      scene(t).outcomes[0].match = { min: 1, max: 3 };
      scene(t).outcomes[4].match = { result: "success" };
    });
    expect(codes(template).errors).toEqual(["outcome_match_invalid", "outcome_match_invalid"]);
  });

  it("one check per outcome group in a scene", () => {
    const template = edit((t) => {
      scene(t).checks[1].group = "roll";
    });
    expect(codes(template).errors).toContain("check_group_duplicate");
  });

  it("traitKey and heroSlotId must exist; strength:<role> must name a role", () => {
    const template = edit((t) => {
      scene(t).checks[0].traitKey = "swimming";
      scene(t).checks.push({
        id: "c3",
        order: 2,
        group: "roll_pilot",
        mode: "SKILL",
        die: 20,
        traitKey: "strength:pilot",
        dc: 12,
        heroSlotId: "slot-pilot",
      });
    });
    expect(codes(template).errors).toEqual(["unknown_trait", "unknown_trait", "unknown_hero_slot"]);
    expect(codes(edit((t) => (scene(t).checks[0].traitKey = "strength:engineer"))).errors).toEqual([]);
  });

  it("exactly one fallback ending", () => {
    expect(codes(edit((t) => (t.endings[2].isFallback = false))).errors).toEqual(["fallback_count_invalid"]);
    const twoFallbacks = edit((t) => {
      t.endings[1].isFallback = true;
      t.endings[1].conditions = [];
    });
    expect(codes(twoFallbacks).errors).toEqual(["fallback_count_invalid"]);
  });

  it("the fallback ending has no conditions", () => {
    const template = edit((t) => {
      t.endings[2].conditions = [{ variableKey: "heat", op: "eq", value: 0 }];
    });
    expect(codes(template).errors).toEqual(["fallback_has_conditions"]);
  });

  it("ending keys are unique", () => {
    expect(codes(edit((t) => (t.endings[1].key = "a_exposed"))).errors).toEqual(["ending_key_duplicate"]);
  });
});

describe("validateGameState: warnings", () => {
  it("the reference template has no warnings", () => {
    expect(validateGameState(validTemplate()).warnings).toEqual([]);
  });

  it("warns about a variable no outcome changes", () => {
    const template = edit((t) => {
      scene(t).outcomes[5].effects = [{ variableKey: "fuel", op: "set", value: "heating" }];
    });
    expect(codes(template)).toEqual({ errors: [], warnings: ["variable_never_changed"] });
  });

  it("warns about an ending that depends on an unchanged variable", () => {
    const template = edit((t) => {
      scene(t).outcomes[5].effects = [{ variableKey: "fuel", op: "set", value: "heating" }];
      t.endings[1].conditions.push({ variableKey: "trusted", op: "eq", value: true });
    });
    expect(codes(template)).toEqual({
      errors: [],
      warnings: ["variable_never_changed", "ending_uses_unchanged_variable"],
    });
  });
});
