import { describe, expect, it } from "vitest";
import { checkSkeleton, mergeSkeleton, parseAnswer } from "..";
import type { GameSkeleton } from "../../types";
import { context, skeleton, skeletonAnswer } from "./fixtures";

const codes = (mutate: (draft: GameSkeleton) => void) => {
  const draft = skeleton();
  mutate(draft);
  return checkSkeleton(draft, context()).problems.map((item) => item.code);
};

const scene = (draft: GameSkeleton, index = 0) => draft.scenes[index];

describe("checkSkeleton", () => {
  it("accepts a valid skeleton", () => {
    expect(checkSkeleton(skeleton(), context()).problems).toEqual([]);
  });

  it("only warns when the scene or variable count differs from the request", () => {
    const { problems } = checkSkeleton(skeleton(), context({ sceneCount: 5, variableCount: 4 }));
    expect(problems.map(({ severity, code }) => [severity, code])).toEqual([
      ["warning", "scene_count_mismatch"],
      ["warning", "variable_count_mismatch"],
    ]);
  });

  it.each<[string, (draft: GameSkeleton) => void]>([
    ["unknown_variable", (d) => (scene(d).outcomes[0].effects = [{ variableKey: "x", op: "add", value: 1 }])],
    ["unknown_hero_slot", (d) => (scene(d).tasks[0].role = "gamma")],
    ["scene_without_tasks", (d) => (scene(d).tasks = [])],
    ["task_leads_nowhere", (d) => scene(d).tasks.push({ key: "talk", role: "alpha" })],
    ["task_without_effect", (d) => scene(d).outcomes.slice(0, 2).forEach((outcome) => (outcome.effects = []))],
    ["check_task_unknown", (d) => (scene(d).checks[0].task = "other")],
    ["outcome_group_unlinked", (d) => (scene(d).outcomes[4].group = "other")],
    ["focus_without_task", (d) => (scene(d).tasks[0].role = null)],
    ["role_without_task", (d) => d.scenes.forEach((s) => (s.tasks[1].role = null))],
    ["unknown_trait", (d) => (scene(d).checks[0].trait = "luck")],
    ["add_on_non_counter", (d) => (scene(d).outcomes[0].effects = [{ variableKey: "called", op: "add", value: 1 }])],
    ["effect_value_invalid", (d) => (scene(d).outcomes[0].effects = [{ variableKey: "called", op: "set", value: 2 }])],
    ["skill_die_invalid", (d) => (scene(d).checks[0].die = 12)],
    ["skill_dc_invalid", (d) => (scene(d).checks[0].dc = 10)],
    ["scale_die_invalid", (d) => (scene(d).checks[1].die = 10)],
    ["scale_ranges_overlap", (d) => (scene(d).outcomes[3].match = { min: 3, max: 6 })],
    ["scale_ranges_gap", (d) => (scene(d).outcomes[3].match = { min: 5, max: 6 })],
    ["skill_result_missing", (d) => scene(d).outcomes.splice(1, 1)],
    ["ending_count_mismatch", (d) => d.endings.push({ ...d.endings[0], key: "extra" })],
    ["fallback_count_invalid", (d) => (d.endings[1].isFallback = false)],
    ["scenes_empty", (d) => (d.scenes = [])],
    ["text_missing", (d) => (d.endings[0].titleEn = "")],
    ["variable_never_changed", (d) => d.scenes.forEach((s) => (s.outcomes[4].effects = []))],
    ["variable_unused", (d) => d.endings[0].conditions.pop()],
    ["ending_unreachable", (d) => (d.endings[0].conditions[0].op = "gt") && (d.variables[0].initial = 0)],
    ["final_scene_no_impact", (d) => scene(d, 1).outcomes.forEach((outcome) => (outcome.effects = []))],
    ["forbidden_word", (d) => (scene(d).summaryEn = "A Generator hums")],
  ])("reports %s", (code, mutate) => {
    expect(codes(mutate)).toContain(code);
  });

  it("only warns about a scene without a title", () => {
    const draft = skeleton();
    draft.scenes[0].titleEn = "";
    expect(checkSkeleton(draft, context()).problems).toMatchObject([
      { severity: "warning", code: "text_missing", path: `${draft.scenes[0].sceneKey}.titleEn` },
    ]);
  });

  it("limits the heroes in focus by the setting", () => {
    const found = (focusHeroes: "AUTO" | "ALL") =>
      checkSkeleton(skeleton(), context({ focusHeroes })).problems.map((item) => item.code);
    expect(found("ALL")).toEqual([]);
    expect(found("AUTO")).toEqual(["too_many_in_focus", "too_many_in_focus"]);
  });

  it("reports a hero who never gets a task", () => {
    expect(codes((d) => d.scenes.forEach((s) => (s.focusRoles = ["alpha"])))).toEqual(["role_never_in_focus"]);
  });

  it("requires only the chosen languages", () => {
    const draft = skeleton();
    draft.endings[0].titleRu = "";
    expect(checkSkeleton(draft, context({ languages: ["en"] })).problems).toEqual([]);
  });

  it("skips forbidden words that are part of the host's data or inside other words", () => {
    expect(codes((d) => (d.scenes[0].summaryEn = "lighthouse regenerators"))).toEqual([]);
  });

  it("addresses validator problems by keys", () => {
    const draft = skeleton();
    scene(draft, 1).outcomes[1].effects = [{ variableKey: "x", op: "add", value: 1 }];
    expect(checkSkeleton(draft, context()).problems).toContainEqual(
      expect.objectContaining({ path: "scene_02.outcomes.failure.effects.0" }),
    );
  });

  it("applies silent fixes", () => {
    const answer = skeletonAnswer();
    const first = answer.scenes[0];
    Object.assign(first.checks[0], { die: "d20", dc: "12", trait: " Tech ", mode: "skill" });
    first.focusRoles = ["Alpha ", "BETA"];
    first.outcomes.splice(2, 2, first.outcomes[3], first.outcomes[2]);
    Object.assign(answer.variables[0], { initial: "20" });
    Object.assign(answer.endings[0].conditions[0], { value: 9 });
    const parsed = parseAnswer(JSON.stringify(answer));
    if (parsed.status !== "ok" || parsed.pass !== "skeleton") throw new Error("not parsed");

    const { skeleton: fixed, problems } = checkSkeleton(mergeSkeleton(null, parsed.patch), context());
    expect(problems.filter((item) => item.severity === "error")).toEqual([]);
    expect(fixed.variables[0].initial).toBe(6);
    expect(fixed.endings[0].conditions[0].value).toBe(6);
    expect(fixed.scenes[0].focusRoles).toEqual(["alpha", "beta"]);
    expect(fixed.scenes[0].outcomes.map((o) => o.key)).toEqual(["success", "failure", "low", "high", "call", "quiet"]);
  });
});

describe("reachability", () => {
  const unreachable = (mutate: (draft: GameSkeleton) => void) => codes(mutate).includes("ending_unreachable");

  it("counts the tasks of a hero: without them somebody else rolls", () => {
    expect(unreachable(() => undefined)).toBe(false);
  });

  it("flags a flag nobody sets", () => {
    expect(unreachable((d) => d.scenes.forEach((s) => (s.outcomes[4].effects = [])))).toBe(true);
  });

  it("accumulates counters across scenes", () => {
    expect(unreachable((d) => (d.endings[0].conditions[0].value = 5))).toBe(false);
    expect(unreachable((d) => (d.endings[0].conditions[0].value = 6))).toBe(true);
  });
});

describe("mergeSkeleton", () => {
  it("replaces only the parts a fix contains", () => {
    const merged = mergeSkeleton(skeleton(), {
      variables: [{ key: "heat", max: 8 }],
      scenes: [
        {
          sceneKey: "scene_02",
          outcomes: [{ key: "failure", group: "roll", labelRu: "x", labelEn: "x", match: { result: "failure" }, effects: [] }],
        },
      ],
    });
    expect(merged.variables[0]).toMatchObject({ max: 8, min: 0, initial: 3 });
    expect(merged.scenes[1].outcomes).toHaveLength(6);
    expect(merged.scenes[1].outcomes[1].labelEn).toBe("x");
    expect(merged.scenes[0]).toEqual(skeleton().scenes[0]);
    expect(merged.masterNotes).toBe("notes");
  });

  it("replaces a scene sent whole", () => {
    const merged = mergeSkeleton(skeleton(), {
      scenes: [{ sceneKey: "scene_01", type: "STORY", tasks: [], checks: [], outcomes: [] }],
    });
    expect(merged.scenes[0].outcomes).toEqual([]);
  });
});
