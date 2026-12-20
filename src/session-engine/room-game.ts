import type {
  CheckDefinition,
  DifficultyLevel,
  EndingDefinition,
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
  checks: CheckDefinition[];
  outcomes: RoomOutcomeDefinition[];
};

export type RoomTraitRef = {
  id: string;
  key: string;
  labelRu: string;
  labelEn: string;
};

export type RoomHeroSlotRef = {
  id: string;
  key: string;
};

/** Template data the session needs to compute checks, outcomes and the forecast. */
export type RoomGameData = {
  level: DifficultyLevel | null;
  variables: RoomVariableDefinition[];
  endings: RoomEndingDefinition[];
  scenes: RoomSceneGameData[];
  traits: RoomTraitRef[];
  heroSlots: RoomHeroSlotRef[];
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

/** Stable narration id, so the same text is shown or hidden again instead of duplicated. */
export function transitionNarrationId(sceneKey: string, outcomeId: string): string {
  return ["transition", sceneKey, outcomeId].join(":");
}
