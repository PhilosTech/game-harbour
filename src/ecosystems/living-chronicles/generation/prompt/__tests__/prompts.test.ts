import { describe, expect, it } from "vitest";
import type { GenerationLanguage } from "../../types";
import { buildFixPrompt, buildSkeletonPrompt, buildTextsPrompt, getForbiddenWords, planTextBatches } from "..";
import { heroGame, noHeroGame, params, skeleton } from "./fixtures";

const LEVELS = ["STANDARD", "EXTENDED"] as const;
const skilledGame = { ...heroGame, skills: [{ key: "skill_a", labelRu: "K-ru", labelEn: "K-en" }] };
const GAMES = [
  ["heroes", heroGame],
  ["no heroes", noHeroGame],
] as const;
const LOCALES: GenerationLanguage[] = ["ru", "en"];
const FORMAT_VALUES = /^(<[^<>]+>|skeleton|texts|COUNTER|FLAG|CHOICE|CHECK|SKILL|SCALE|success|failure|add|set|gte|CONFLICT)$/;
const request = { sceneKeys: ["scene_0", "scene_1"], endingKeys: ["end_0"] };

function sampleStrings(prompt: string): string[] {
  const samples = [...prompt.matchAll(/(?:Образец формы|Sample of form)[^\n]*\n```json\n([\s\S]*?)\n```/g)];
  expect(samples).toHaveLength(1);
  const values: string[] = [];
  const walk = (value: unknown): void => {
    if (typeof value === "string") values.push(value);
    else if (value && typeof value === "object") Object.values(value).forEach(walk);
  };
  walk(JSON.parse(samples[0][1]));
  return values;
}

describe.each(LEVELS)("prompts, %s", (level) => {
  it.each(GAMES)("match snapshots with %s", (_, game) => {
    expect(buildSkeletonPrompt(game, params({ level }))).toMatchSnapshot("skeleton");
    expect(buildTextsPrompt(game, params({ level }), skeleton(3), request)).toMatchSnapshot("texts");
  });

  it.each(GAMES)("use only placeholders and format values in samples with %s", (_, game) => {
    for (const locale of LOCALES) {
      const prompts = [
        buildSkeletonPrompt(game, params({ level }), locale),
        buildTextsPrompt(game, params({ level }), skeleton(3), request, locale),
        buildFixPrompt("skeleton", [], params({ level }), locale),
        buildFixPrompt("texts", [], params({ level }), locale),
      ];
      for (const value of prompts.flatMap(sampleStrings)) expect(value).toMatch(FORMAT_VALUES);
    }
  });
});

/** Words only the extended level may use. */
const EXTENDED_ONLY = /\bd(8|10|12)\b|[Rr]elation|[Оо]тношени|[Hh]idden (event|table)|hiddenTable|[Сс]крыт\S* событи|BOND|CONFLICT|[Сс]вязк/;

describe("dice rules by level", () => {
  const prompts = (level: (typeof LEVELS)[number], locale: GenerationLanguage) => [
    buildSkeletonPrompt(skilledGame, params({ level }), locale),
    buildTextsPrompt(skilledGame, params({ level }), skeleton(3), request, locale),
    buildFixPrompt("skeleton", [], params({ level }), locale),
    buildFixPrompt("texts", [], params({ level }), locale),
  ];

  it.each(LOCALES)("the standard level never mentions extended mechanics (%s)", (locale) => {
    for (const prompt of prompts("STANDARD", locale)) expect(prompt).not.toMatch(EXTENDED_ONLY);
  });

  it.each(LOCALES)("each level asks for its own parts (%s)", (locale) => {
    const [standard] = prompts("STANDARD", locale);
    const [extended] = prompts("EXTENDED", locale);
    for (const part of ["skillTags", "heroTags", "requiredTag", "favoredRole", "isHazardous"]) {
      expect(standard).toContain(part);
      expect(extended).toContain(part);
    }
    for (const part of ["relations", "hiddenTable", "d8", "d10", "d12"]) expect(extended).toContain(part);
  });

  it.each(LEVELS)("asks to reuse the game's skills and keeps examples out, %s", (level) => {
    for (const locale of LOCALES) {
      const prompt = buildSkeletonPrompt(skilledGame, params({ level }), locale);
      expect(prompt).toContain("`skill_a`");
      for (const value of sampleStrings(prompt)) expect(value).toMatch(FORMAT_VALUES);
      // Rules about the new parts name fields and dice only, never a quoted or sample value.
      const rules = prompt.split("\n## ").filter((part) => /d4|skillTags|hiddenTable|`relations`/.test(part.split("\n")[0] + part));
      for (const part of rules.filter((part) => !part.includes("```"))) {
        expect(part.replace(/«Данных игры»|"Game data"/g, "")).not.toMatch(/«[^»]+»|"[^"]+"/);
      }
    }
  });
});

describe("languages", () => {
  it.each([
    ["ru", /[a-z]En\b|-en\b|английск/],
    ["en", /[a-z]Ru\b|-ru\b|Russian|русск/],
  ] as const)("a %s-only game does not request the other one", (language, other) => {
    const only = params({ languages: [language] });
    for (const locale of LOCALES) {
      expect(buildSkeletonPrompt(heroGame, only, locale)).not.toMatch(other);
      expect(buildTextsPrompt(heroGame, only, skeleton(3), request, locale)).not.toMatch(other);
    }
  });
});

describe("fix prompt", () => {
  it("asks for the whole skeleton but only the corrected texts", () => {
    expect(buildFixPrompt("skeleton", [], params(), "en")).toContain("The complete skeleton");
    expect(buildFixPrompt("texts", [], params(), "en")).toContain("Only corrected elements");
  });

  it("lists problems by key", () => {
    const problem = { severity: "error" as const, code: "c", path: "scene_04.outcomes.failure", detail: "Broken" };
    expect(buildFixPrompt("skeleton", [problem], params())).toContain("`scene_04.outcomes.failure`: Broken");
  });
});

describe("few roles", () => {
  const withHeroes = (count: number) => ({ ...heroGame, heroes: heroGame.heroes.slice(0, count) });
  const extended = params({ level: "EXTENDED" });

  it("asks one role for no more skills than it can hold and for no relations", () => {
    const prompt = buildSkeletonPrompt(withHeroes(1), extended, "en");
    expect(prompt).toContain("`skillTags`: 1-3 skills");
    expect(prompt).not.toMatch(/relations|2-3 roles/);
  });

  it("asks two roles for a single relation", () => {
    const prompt = buildSkeletonPrompt(withHeroes(2), extended, "en");
    expect(prompt).toContain("`skillTags`: 4-6 skills");
    expect(prompt).toContain("one entry for the only pair of roles");
  });
});

describe("text batches", () => {
  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])("cover %i scenes and endings exactly once", (count) => {
    const source = skeleton(count, 3);
    const batches = planTextBatches(source);
    expect(batches.flatMap((batch) => batch.sceneKeys)).toEqual(source.scenes.map((scene) => scene.sceneKey));
    expect(batches.flatMap((batch) => batch.endingKeys)).toEqual(source.endings.map((ending) => ending.key));
    expect(batches.at(-1)?.endingKeys).toHaveLength(3);
    if (count > 1) {
      for (const batch of batches) {
        expect(batch.sceneKeys.length).toBeGreaterThanOrEqual(2);
        expect(batch.sceneKeys.length).toBeLessThanOrEqual(4);
      }
    }
  });
});

it("has no forbidden words because the prompts carry no examples", () => {
  expect(getForbiddenWords()).toEqual([]);
});
