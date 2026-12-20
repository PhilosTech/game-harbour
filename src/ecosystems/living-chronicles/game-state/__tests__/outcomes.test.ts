import { describe, expect, it } from "vitest";
import { findUnclaimedRoleChecks, matchOutcome } from "../outcomes";
import type { CheckDefinition, OutcomeDefinition } from "../types";
import { validTemplate } from "./fixtures";

const { outcomes } = validTemplate().scenes[0];

describe("matchOutcome", () => {
  it("suggests by success or failure for a SKILL group", () => {
    expect(matchOutcome(outcomes, { group: "roll", success: true, natural: 15 })?.id).toBe("o1");
    expect(matchOutcome(outcomes, { group: "roll", success: false, natural: 3 })?.id).toBe("o2");
  });

  it("suggests by the die range for a SCALE group", () => {
    expect(matchOutcome(outcomes, { group: "storm", success: null, natural: 3 })?.id).toBe("o3");
    expect(matchOutcome(outcomes, { group: "storm", success: null, natural: 4 })?.id).toBe("o4");
  });

  it("only looks inside the check's own group", () => {
    const withOtherGroup: OutcomeDefinition[] = [
      { id: "x", order: 0, group: "roll_doctor", match: { result: "success" }, effects: [] },
      ...outcomes,
    ];
    expect(matchOutcome(withOtherGroup, { group: "roll", success: true, natural: 15 })?.id).toBe("o1");
  });

  it("the first match by order wins", () => {
    const list: OutcomeDefinition[] = [
      { id: "late", order: 5, group: "roll", match: { result: "success" }, effects: [] },
      { id: "early", order: 1, group: "roll", match: { result: "success" }, effects: [] },
    ];
    expect(matchOutcome(list, { group: "roll", success: true, natural: 15 })?.id).toBe("early");
  });

  it("gives no suggestion for a free check, a decision group or an uncovered range", () => {
    expect(matchOutcome(outcomes, { group: null, success: true, natural: 15 })).toBeNull();
    expect(matchOutcome(outcomes, { group: "choice", success: true, natural: 15 })).toBeNull();
    expect(matchOutcome(outcomes, { group: "storm", success: null, natural: 9 })).toBeNull();
  });
});

describe("per-hero checks", () => {
  const checks: Pick<CheckDefinition, "group" | "heroSlotId">[] = [
    { group: "roll", heroSlotId: null },
    { group: "roll_engineer", heroSlotId: "slot-engineer" },
    { group: "roll_doctor", heroSlotId: "slot-doctor" },
  ];

  it("lists role checks whose hero nobody took, so the host can hand them over or skip", () => {
    expect(findUnclaimedRoleChecks(checks, ["slot-engineer"]).map((check) => check.group)).toEqual(["roll_doctor"]);
  });

  it("never lists a check where the host chooses the roller", () => {
    expect(findUnclaimedRoleChecks(checks, []).map((check) => check.group)).toEqual(["roll_engineer", "roll_doctor"]);
  });
});
