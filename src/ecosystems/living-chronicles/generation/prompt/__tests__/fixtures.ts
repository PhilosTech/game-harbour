import type { GameSkeleton, GenerationGameData, GenerationParams } from "../../types";

export const heroGame: GenerationGameData = {
  titleRu: "T-ru",
  titleEn: "T-en",
  descriptionRu: "D-ru",
  descriptionEn: "D-en",
  masterNotes: "M",
  heroes: ["a", "b", "c"].map((id) => ({
    key: `role_${id}`,
    labelRu: `R-${id}-ru`,
    labelEn: `R-${id}-en`,
    strengthRu: `S-${id}-ru`,
    strengthEn: `S-${id}-en`,
    weaknessRu: `W-${id}-ru`,
    weaknessEn: `W-${id}-en`,
  })),
  traits: [{ key: "trait_a", labelRu: "A-ru", labelEn: "A-en" }],
  skills: [],
};

export const noHeroGame: GenerationGameData = { ...heroGame, heroes: [] };

export function params(overrides: Partial<GenerationParams> = {}): GenerationParams {
  return {
    level: "STANDARD",
    sceneCount: 6,
    durationMinutes: 75,
    endingCount: 3,
    variableCount: 3,
    focusHeroes: "FEW",
    languages: ["ru", "en"],
    plot: "P",
    wishes: "",
    ...overrides,
  };
}

export function skeleton(sceneCount: number, endingCount = 2): GameSkeleton {
  return {
    masterNotes: "N",
    skillTags: [],
    heroTags: [],
    relations: [],
    variables: [],
    endings: Array.from({ length: endingCount }, (_, index) => ({
      key: `end_${index}`,
      titleRu: "E-ru",
      titleEn: "E-en",
      priority: index,
      conditions: [],
      isFallback: index === endingCount - 1,
    })),
    scenes: Array.from({ length: sceneCount }, (_, index) => ({
      sceneKey: `scene_${index}`,
      type: "CHECK",
      titleRu: "T-ru",
      titleEn: "T-en",
      summaryRu: "X-ru",
      summaryEn: "X-en",
      focusRoles: [],
      tasks: [{ key: `task_${index}`, role: null }],
      checks: [],
      outcomes: [{ key: `out_${index}`, group: `task_${index}`, labelRu: "L-ru", labelEn: "L-en", match: null, effects: [] }],
      illustrations: [],
      isHazardous: false,
      hasPersonalEndings: false,
      hiddenTable: [],
    })),
  };
}
