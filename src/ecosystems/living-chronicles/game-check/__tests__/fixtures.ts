import type { EditorGame } from "@/ecosystems/living-chronicles/types/editor-game";
import type { EditorSceneDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { defaultGenerationSettings } from "@/ecosystems/living-chronicles/lib/generation-settings";

export const hero = (key: string) => ({
  id: `id_${key}`,
  key,
  labelRu: key,
  labelEn: key,
  strengthTraitRu: `s_${key}`,
  strengthTraitEn: `s_${key}`,
  strengthValue: 5,
  weaknessTraitRu: `w_${key}`,
  weaknessTraitEn: `w_${key}`,
  weaknessValue: 3,
});
export const trait = (key: string) => ({ id: `id_${key}`, key, labelRu: key, labelEn: key });
export const skill = trait;

export function scene(sceneKey: string, order: number, heroKeys: string[]): EditorSceneDto {
  return {
    id: `id_${sceneKey}`,
    sceneKey,
    order,
    type: "STORY",
    titleRu: "",
    titleEn: "",
    contentRu: "text",
    contentEn: "text",
    hostOnlyNotes: null,
    imageUrl: null,
    tasks: heroKeys.map((key, index) => ({
      id: `${sceneKey}_${key}`,
      order: index + 1,
      key: `task_${key}`,
      textRu: "text",
      textEn: "text",
      heroSlotId: `id_${key}`,
    })),
    illustrations: [],
    checks: [],
    outcomes: [],
    isHazardous: false,
    hasPersonalEndings: false,
    hiddenTable: null,
    lostRoles: [],
  };
}

/** A game right after it was created: only the description is there. */
export function newGame(overrides: Partial<EditorGame> = {}): EditorGame {
  return {
    id: "game",
    titleRu: "title",
    titleEn: "title",
    descriptionRu: "text",
    descriptionEn: "text",
    masterNotes: "",
    heroSlots: [],
    traits: [],
    traitPointsPerStat: 3,
    defaultStrengthValue: 5,
    defaultWeaknessValue: 3,
    isWithoutRoles: false,
    scenes: [],
    gameState: { variables: [], endings: [], warnings: [], errors: [] },
    dice: { level: null, diceConfig: null, skills: [], heroTags: [], relations: [], warnings: [] },
    generationSettings: defaultGenerationSettings(),
    addOns: { addOns: [], content: { goals: [], items: [], scenes: [] } },
    ...overrides,
  };
}

const traits = ["a", "b", "c"].map(trait);

export const withSetup = (overrides: Partial<EditorGame> = {}) =>
  newGame({ heroSlots: [hero("one"), hero("two")], traits, ...overrides });

export const builtGame = (overrides: Partial<EditorGame> = {}) =>
  withSetup({ scenes: [scene("first", 1, ["one"]), scene("last", 2, ["two"])], ...overrides });
