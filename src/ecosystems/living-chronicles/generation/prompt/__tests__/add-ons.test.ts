import { describe, expect, it } from "vitest";
import { ADD_ONS, CONTENT_ADD_ONS } from "@/ecosystems/living-chronicles/add-ons/types";
import { buildAddOnsPrompt, buildSkeletonPrompt, buildTextsPrompt } from "..";
import { heroGame, params, skeleton } from "./fixtures";

const story = { variables: [], endings: [], scenes: [], heroes: [], traitKeys: [], languages: ["ru" as const, "en" as const] };
const request = { sceneKeys: ["scene_0"], endingKeys: [] };

describe("add-ons in prompts", () => {
  it("leaves the prompts alone when the list is empty", () => {
    const empty = { ...heroGame, addOns: [] };
    expect(buildSkeletonPrompt(empty, params())).toBe(buildSkeletonPrompt(heroGame, params()));
    expect(buildTextsPrompt(empty, params(), skeleton(2), request)).toBe(buildTextsPrompt(heroGame, params(), skeleton(2), request));
  });

  it("prepares the skeleton and the texts for the add-ons", () => {
    const all = { ...heroGame, addOns: [...ADD_ONS] };
    expect(buildSkeletonPrompt(all, params())).toContain("Дополнения этой игры");
    expect(buildTextsPrompt(all, params(), skeleton(2), request, "en")).toContain("Add-ons of this game");
  });

  it.each(["ru", "en"] as const)("asks for the requested add-ons only, %s", (locale) => {
    const all = buildAddOnsPrompt(heroGame, params(), story, [...CONTENT_ADD_ONS], locale);
    for (const field of ["echoes", "twist", "pair", "onlyIf", "goals", "items"]) expect(all).toContain(`"${field}"`);
    const one = buildAddOnsPrompt(heroGame, params(), story, ["ITEMS"], locale);
    expect(one).toContain('"items"');
    expect(one).not.toMatch(/onlyIf|echoes|twist|goals/);
  });

  it("asks only for the languages of the game", () => {
    const prompt = buildAddOnsPrompt(heroGame, params(), { ...story, languages: ["ru"] }, [...CONTENT_ADD_ONS]);
    expect(prompt).not.toContain("textEn");
  });
});
