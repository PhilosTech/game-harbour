import type { AddOn, GameItem, PersonalGoal, SceneAddOns } from "@/ecosystems/living-chronicles/add-ons/types";
import type {
  CheckDefinition,
  DiceConfig,
  DifficultyLevel,
  EndingDefinition,
  HeroRelation,
  HeroSlotRef,
  HiddenRow,
  OutcomeDefinition,
  VariableDefinition,
} from "@/ecosystems/living-chronicles/game-state";

export type RoomVariableDefinition = VariableDefinition & {
  order: number;
  labelRu: string;
  labelEn: string;
  visibleToPlayers: boolean;
};

export type RoomEndingDefinition = EndingDefinition & {
  titleRu: string;
  titleEn: string;
  leaningRu: string | null;
  leaningEn: string | null;
  epilogueRu: string;
  epilogueEn: string;
};

export type RoomOutcomeDefinition = OutcomeDefinition & {
  labelRu: string;
  labelEn: string;
  textRu: string | null;
  textEn: string | null;
};

export type RoomSceneGameData = {
  sceneKey: string;
  order: number;
  /** Which checks a shown task stands for: `key` is their `taskKey`. */
  tasks?: { id: string; key: string | null }[];
  checks: CheckDefinition[];
  outcomes: RoomOutcomeDefinition[];
  isHazardous?: boolean;
  /** Outcome texts here are personal endings: kept for the finale. */
  hasPersonalEndings?: boolean;
  hiddenTable?: HiddenRow[] | null;
  addOns?: SceneAddOns;
};

export type RoomTraitRef = {
  id: string;
  key: string;
  labelRu: string;
  labelEn: string;
};

export type RoomSkillTag = {
  key: string;
  labelRu: string;
  labelEn: string;
};

export type RoomHeroRelation = HeroRelation & {
  noteRu: string;
  noteEn: string;
};

/** Template data the session needs to compute checks, outcomes and the forecast. */
export type RoomGameData = {
  level: DifficultyLevel | null;
  variables: RoomVariableDefinition[];
  endings: RoomEndingDefinition[];
  scenes: RoomSceneGameData[];
  traits: RoomTraitRef[];
  heroSlots: HeroSlotRef[];
  /** As stored; read it through `resolveDiceConfig`. */
  diceConfig?: DiceConfig | null;
  skillTags?: RoomSkillTag[];
  relations?: RoomHeroRelation[];
  /** Optional mechanics of this game; absent = none. */
  addOns?: AddOn[];
  goals?: PersonalGoal[];
  items?: GameItem[];
};

export function createEmptyRoomGameData(): RoomGameData {
  return {
    level: null,
    variables: [],
    endings: [],
    scenes: [],
    traits: [],
    heroSlots: [],
  };
}

export function findSceneGameData(
  game: RoomGameData,
  sceneKey: string,
): RoomSceneGameData | null {
  return game.scenes.find((scene) => scene.sceneKey === sceneKey) ?? null;
}

export function personalEndingNarrationId(sceneKey: string, outcomeId: string): string {
  return ["personal", sceneKey, outcomeId].join(":");
}

/** Stable narration id, so the same text is shown or hidden again instead of duplicated. */
export function transitionNarrationId(sceneKey: string, outcomeId: string): string {
  return ["transition", sceneKey, outcomeId].join(":");
}
