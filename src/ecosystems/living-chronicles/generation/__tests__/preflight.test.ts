import { describe, expect, it } from "vitest";
import { checkBeforePrompt } from "../preflight";
import { heroGame, noHeroGame, params } from "../prompt/__tests__/fixtures";
import type { GenerationGameData, GenerationParams } from "../types";

const withHeroes = (count: number): GenerationGameData => ({
  ...heroGame,
  heroes: Array.from({ length: count }, (_, index) => ({ ...heroGame.heroes[0], key: `role_${index}` })),
});
const skills = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ key: `skill_${index}`, labelRu: "S", labelEn: "S" }));
const codes = (data: GenerationGameData, overrides: Partial<GenerationParams> = {}) =>
  checkBeforePrompt(data, params(overrides)).map(({ severity, code }) => `${severity}:${code}`);

describe("check before the prompt", () => {
  it("passes ordinary games", () => {
    expect(codes(heroGame)).toEqual([]);
    expect(codes(noHeroGame)).toEqual([]);
    expect(codes({ ...heroGame, addOns: ["PAIR_TASKS", "BRANCHES", "PERSONAL_GOALS"] })).toEqual([]);
  });

  it("only warns about a single role", () => {
    expect(codes(withHeroes(1))).toEqual(["warning:preflight_one_role"]);
  });

  it("stops when the roles cannot hold the skills", () => {
    expect(codes({ ...withHeroes(2), skills: skills(6) })).toEqual([]);
    expect(codes({ ...withHeroes(2), skills: skills(7) })).toEqual(["error:preflight_too_many_skills"]);
  });

  it("stops when some roles would never get a task", () => {
    expect(codes(withHeroes(5), { focusHeroes: "ONE", sceneCount: 6 })).toEqual([]);
    expect(codes(withHeroes(6), { focusHeroes: "ONE", sceneCount: 6 })).toEqual(["error:preflight_roles_without_scene"]);
  });

  it("stops when every role in a scene needs too many checks", () => {
    expect(codes(withHeroes(12), { focusHeroes: "ALL" })).toEqual([]);
    expect(codes(withHeroes(13), { focusHeroes: "ALL" })).toEqual(["error:preflight_scene_overloaded"]);
  });

  it("stops when an add-on has nothing to work with", () => {
    expect(codes({ ...noHeroGame, addOns: ["PAIR_TASKS", "PERSONAL_GOALS"] })).toEqual([
      "error:preflight_pair_needs_roles",
      "error:preflight_goals_need_roles",
    ]);
    expect(codes({ ...heroGame, addOns: ["PAIR_TASKS"] }, { focusHeroes: "ONE" })).toEqual(["error:preflight_pair_needs_focus"]);
    expect(codes({ ...heroGame, addOns: ["BRANCHES"] }, { sceneCount: 3 })).toEqual(["error:preflight_branch_needs_scenes"]);
  });

  it("warns about missing traits and very short scenes", () => {
    expect(codes({ ...heroGame, traits: [] })).toEqual(["warning:preflight_no_traits"]);
    expect(codes(heroGame, { sceneCount: 12, durationMinutes: 30 })).toEqual(["warning:preflight_scenes_too_short"]);
  });
});
