import type { GameSkeleton, GameTexts } from "../../types";
import { mergeSkeleton, mergeTexts, type ImportContext } from "..";
import type { SkeletonPatch, TextsPatch } from "..";

const hero = (key: string) => ({
  key,
  labelRu: key,
  labelEn: key,
  strengthRu: "",
  strengthEn: "",
  weaknessRu: "",
  weaknessEn: "",
});

export function context(overrides: Partial<ImportContext["params"]> = {}): ImportContext {
  return {
    params: {
      level: "STANDARD",
      sceneCount: 2,
      durationMinutes: 75,
      endingCount: 2,
      variableCount: 2,
      focusHeroes: "ALL",
      languages: ["ru", "en"],
      plot: "",
      wishes: "",
      ...overrides,
    },
    data: {
      titleRu: "Игра",
      titleEn: "Game about a lighthouse",
      descriptionRu: "",
      descriptionEn: "",
      masterNotes: "",
      heroes: [hero("alpha"), hero("beta")],
      traits: [{ key: "tech", labelRu: "Техника", labelEn: "Tech" }],
      skills: [],
    },
    forbiddenWords: ["generator", "lighthouse"],
  };
}

const both = (name: string, value: string) => ({ [`${name}Ru`]: value, [`${name}En`]: value });

const label = (value: string) => both("label", value) as { labelRu: string; labelEn: string };

export function skeletonAnswer() {
  const scene = (sceneKey: string) => ({
    sceneKey,
    type: "CHECK",
    ...both("title", "title"),
    ...both("summary", "summary"),
    focusRoles: ["alpha", "beta"],
    tasks: [
      { key: "alpha_task", role: "alpha" },
      { key: "beta_task", role: "beta" },
      { key: "choice", role: null },
    ],
    checks: [
      { group: "roll", task: "alpha_task", ...label("fix"), mode: "SKILL", die: 20, trait: "tech", dc: 12 },
      { group: "storm", task: "beta_task", ...label("wait out"), mode: "SCALE", die: 6, trait: null, dc: null },
    ],
    outcomes: [
      { key: "success", group: "roll", ...label("ok"), match: { result: "success" }, effects: [{ variableKey: "heat", op: "add", value: 1 }] },
      { key: "failure", group: "roll", ...label("no"), match: { result: "failure" }, effects: [{ variableKey: "heat", op: "add", value: -1 }] },
      { key: "low", group: "storm", ...label("low"), match: { min: 1, max: 3 }, effects: [] },
      { key: "high", group: "storm", ...label("high"), match: { min: 4, max: 6 }, effects: [{ variableKey: "heat", op: "add", value: -1 }] },
      { key: "call", group: "choice", ...label("call"), match: null, effects: [{ variableKey: "called", op: "set", value: true }] },
      { key: "quiet", group: "choice", ...label("quiet"), match: null, effects: [] },
    ],
    illustrations: [label("screen")],
  });
  return {
    version: 4,
    pass: "skeleton",
    masterNotes: "notes",
    variables: [
      { key: "heat", ...label("Heat"), kind: "COUNTER", min: 0, max: 6, initial: 3, visibleToPlayers: true },
      { key: "called", ...label("Called"), kind: "FLAG", initial: false, visibleToPlayers: false },
    ],
    endings: [
      {
        key: "saved",
        ...both("title", "Saved"),
        priority: 1,
        conditions: [
          { variableKey: "heat", op: "gte", value: 4 },
          { variableKey: "called", op: "eq", value: true },
        ],
        isFallback: false,
      },
      { key: "lost", ...both("title", "Lost"), priority: 2, conditions: [], isFallback: true },
    ],
    scenes: [scene("scene_01"), scene("scene_02")],
  };
}

export const skeleton = (): GameSkeleton => mergeSkeleton(null, skeletonAnswer() as unknown as SkeletonPatch);

export function sceneTexts(sceneKey: string) {
  return {
    sceneKey,
    ...(both("content", "a".repeat(700)) as { contentRu: string; contentEn: string }),
    hostOnlyNotes: "secret",
    tasks: ["alpha_task", "beta_task", "choice"].map((key) => ({ key, textRu: "task", textEn: "task" })),
    outcomes: ["success", "failure", "low", "high", "call", "quiet"].map((key) => ({ key, textRu: "t", textEn: "t" })),
  };
}

export function endingTexts(key: string) {
  return {
    key,
    ...(both("leaning", "leaning") as { leaningRu: string; leaningEn: string }),
    ...(both("epilogue", "e".repeat(500)) as { epilogueRu: string; epilogueEn: string }),
  };
}

export const textsPatch = (): TextsPatch => ({
  scenes: [sceneTexts("scene_01"), sceneTexts("scene_02")],
  endings: [endingTexts("saved"), endingTexts("lost")],
});

export const texts = (): GameTexts => mergeTexts({ scenes: [], endings: [] }, textsPatch());
