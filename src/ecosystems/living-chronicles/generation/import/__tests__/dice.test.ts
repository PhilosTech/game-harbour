import { describe, expect, it } from "vitest";
import { checkSkeleton, DROPPED_PART_CODE, mergeSkeleton, parseAnswer, type SkeletonPatch } from "..";
import type { GameSkeleton, ImportProblem } from "../../types";
import { context, skeletonAnswer } from "./fixtures";

const both = (name: string, value: string) => ({ [`${name}Ru`]: value, [`${name}En`]: value });
const row = (min: number, max: number, effects: object[] = []) => ({ min, max, ...both("text", "t"), effects });

function extendedAnswer() {
  const answer = skeletonAnswer();
  const [first, second] = answer.scenes;
  return {
    ...answer,
    skillTags: [{ key: "Repair", ...both("label", "Repair") }],
    heroTags: [
      { role: "ALPHA", tags: ["repair"] },
      { role: "beta", tags: ["repair"] },
    ],
    relations: [{ roleA: "Beta", roleB: "alpha", kind: "bond", ...both("note", "n") }],
    scenes: [
      {
        ...first,
        isHazardous: "true",
        checks: [{ ...first.checks[0], requiredTag: "REPAIR", favoredRole: "Alpha" }, first.checks[1]],
        hiddenTable: [row(7, 12), row(1, 6, [{ variableKey: "heat", op: "add", value: 1 }])],
      },
      second,
    ],
  };
}

const parsed = (value: unknown): SkeletonPatch => {
  const answer = parseAnswer(JSON.stringify(value));
  if (answer.status !== "ok" || answer.pass !== "skeleton") throw new Error("not a skeleton");
  return answer.patch;
};

const EXTENDED = context({ level: "EXTENDED" });

/** The scale die follows the level. */
const onExtended = (skeleton: GameSkeleton): GameSkeleton => ({
  ...skeleton,
  scenes: skeleton.scenes.map((scene) => ({
    ...scene,
    checks: scene.checks.map((check) => (check.mode === "SCALE" ? { ...check, die: 10 } : check)),
    outcomes: scene.outcomes.map((outcome) =>
      outcome.key === "high" ? { ...outcome, match: { min: 4, max: 10 } } : outcome,
    ),
  })),
});

const extended = () => onExtended(mergeSkeleton(null, parsed(extendedAnswer())));

const problemsOf = (mutate: (draft: GameSkeleton) => void, target = EXTENDED): ImportProblem[] => {
  const draft = extended();
  mutate(draft);
  return checkSkeleton(draft, target).problems;
};

const find = (problems: ImportProblem[], code: string) => problems.find((item) => item.code === code);

describe("dice parts of a skeleton", () => {
  it("parses and normalises small slips", () => {
    const { skeleton, problems } = checkSkeleton(extended(), EXTENDED);
    expect(problems.filter((item) => item.severity === "error")).toEqual([]);
    expect(skeleton.skillTags[0].key).toBe("repair");
    expect(skeleton.heroTags[0]).toEqual({ role: "alpha", tags: ["repair"] });
    expect(skeleton.relations[0]).toMatchObject({ roleA: "alpha", roleB: "beta", kind: "BOND" });
    expect(skeleton.scenes[0].checks[0]).toMatchObject({ requiredTag: "repair", favoredRole: "alpha" });
    expect(skeleton.scenes[0].isHazardous).toBe(true);
    expect(skeleton.scenes[0].hiddenTable.map((item) => item.min)).toEqual([1, 7]);
  });

  it("accepts an answer without the dice parts and without new warnings", () => {
    const { skeleton, problems } = checkSkeleton(mergeSkeleton(null, parsed(skeletonAnswer())), context());
    expect(skeleton).toMatchObject({ skillTags: [], heroTags: [], relations: [] });
    expect(skeleton.scenes[0]).toMatchObject({ isHazardous: false, hiddenTable: [] });
    expect(skeleton.scenes[0].checks[0]).toMatchObject({ requiredTag: null, favoredRole: null });
    expect(problems).toEqual([]);
  });

  it("accepts a skill the game already has", () => {
    const target = context({ level: "EXTENDED" });
    target.data.skills = [{ key: "climbing", labelRu: "c", labelEn: "c" }];
    const problems = problemsOf((draft) => (draft.scenes[0].checks[0].requiredTag = "climbing"), target);
    expect(find(problems, "unknown_tag")).toBeUndefined();
  });

  it.each<[string, string, (draft: GameSkeleton) => void]>([
    ["unknown_tag", "scene_01.checks.roll", (d) => (d.scenes[0].checks[0].requiredTag = "x")],
    ["unknown_tag", "heroTags.alpha", (d) => (d.heroTags[0].tags = ["x"])],
    ["unknown_hero_slot", "heroTags.gamma", (d) => (d.heroTags[0].role = "gamma")],
    ["unknown_hero_slot", "relations.beta+gamma", (d) => (d.relations[0].roleB = "gamma")],
    ["unknown_hero_slot", "scene_01.checks.roll", (d) => (d.scenes[0].checks[0].favoredRole = "gamma")],
    ["relation_invalid", "relations.alpha+alpha", (d) => Object.assign(d.relations[0], { roleA: "alpha", roleB: "alpha" })],
    ["hidden_rows_invalid", "scene_01.hiddenTable", (d) => (d.scenes[0].hiddenTable[0].max = 5)],
    [
      "hidden_effect_invalid",
      "scene_01.hiddenTable.7-12",
      (d) => (d.scenes[0].hiddenTable[0].effects = [{ variableKey: "heat", op: "add", value: 2 }]),
    ],
    ["text_missing", "skillTags.repair.labelEn", (d) => (d.skillTags[0].labelEn = "")],
    ["text_missing", "scene_01.hiddenTable.7-12.textRu", (d) => (d.scenes[0].hiddenTable[0].textRu = "")],
  ])("reports %s at %s", (code, path, mutate) => {
    const paths = problemsOf(mutate)
      .filter((item) => item.code === code && item.severity === "error")
      .map((item) => item.path);
    expect(paths).toContain(path);
  });

  it("reports two relations for one pair and a repeated skill", () => {
    const answer = extendedAnswer();
    const result = parseAnswer(
      JSON.stringify({
        ...answer,
        skillTags: [...answer.skillTags, ...answer.skillTags],
        relations: [...answer.relations, { roleA: "alpha", roleB: "beta", kind: "CONFLICT" }],
      }),
    );
    expect(result.problems.map((item) => [item.code, item.path])).toEqual([
      ["tag_key_duplicate", "skillTags.repair"],
      ["relation_duplicate", "relations.alpha+beta"],
    ]);
  });

  it("drops extended parts on the standard level with one warning", () => {
    const { skeleton, problems } = checkSkeleton(mergeSkeleton(null, parsed(extendedAnswer())), context());
    expect(skeleton.relations).toEqual([]);
    expect(skeleton.scenes[0].hiddenTable).toEqual([]);
    expect(find(problems, DROPPED_PART_CODE)?.params).toEqual({ keys: "relations, scene_01.hiddenTable" });
    expect(problems.filter((item) => item.severity === "error")).toEqual([]);
  });

  it("warns once per kind of design weakness", () => {
    const problems = problemsOf((draft) => {
      draft.skillTags.push({ key: "a", labelRu: "a", labelEn: "a" }, { key: "b", labelRu: "b", labelEn: "b" });
      draft.heroTags = [];
      draft.relations = [];
      draft.scenes.forEach((scene) => {
        scene.isHazardous = false;
        scene.hiddenTable = [];
        scene.checks.forEach((check) => Object.assign(check, { requiredTag: null, favoredRole: null }));
      });
    });
    const warnings = problems.filter((item) => item.severity === "warning");
    expect(warnings.map((item) => item.code)).toEqual([
      "skill_unheld",
      "hero_without_skills",
      "hazard_missing",
      "dice_count_flat",
      "hidden_event_missing",
      "strong_die_missing",
    ]);
    expect(find(warnings, "skill_unheld")?.params).toEqual({ keys: "repair, a, b" });
  });

  it("warns about too many hazardous scenes", () => {
    const problems = problemsOf((draft) => {
      draft.scenes = [1, 2, 3, 4].map((index) => ({ ...draft.scenes[0], sceneKey: `s${index}` }));
    });
    expect(find(problems, "hazard_too_many")?.params).toEqual({ keys: "s1, s2, s3, s4" });
  });

  it("merges a partial fix without dropping the rest", () => {
    const current = extended();
    const fixed = mergeSkeleton(current, {
      skillTags: [{ key: "climbing", labelRu: "c", labelEn: "c" }],
      heroTags: [{ role: "Beta", tags: ["climbing"] }],
      relations: [{ roleA: "beta", roleB: "alpha", kind: "CONFLICT", noteRu: "", noteEn: "" }],
    });
    expect(fixed.skillTags.map((item) => item.key)).toEqual(["repair", "climbing"]);
    expect(fixed.heroTags.map((item) => item.tags)).toEqual([["repair"], ["climbing"]]);
    expect(fixed.relations).toHaveLength(1);
    expect(fixed.relations[0].kind).toBe("CONFLICT");
    expect(fixed.scenes).toEqual(current.scenes);
  });
});
