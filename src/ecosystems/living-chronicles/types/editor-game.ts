import type { GameAddOnsDto } from "@/ecosystems/living-chronicles/add-ons/types";
import type { HeroSlotSetup } from "@/types/hero-slot-setup";
import type { EditorSceneDto, GameDiceDto, GameStateDto, GenerationSettings } from "./game-state-dto";

export type SetupLabel = {
  /** Absent until saved; sent back so the trait keeps its id and key. */
  id?: string;
  key?: string;
  labelRu: string;
  labelEn: string;
};

/** The saved game as the editor and the launch check see it. */
export type EditorGame = {
  id: string;
  titleRu: string;
  titleEn: string;
  descriptionRu: string;
  descriptionEn: string;
  masterNotes: string;
  heroSlots: HeroSlotSetup[];
  traits: SetupLabel[];
  traitPointsPerStat: number;
  defaultStrengthValue: number;
  defaultWeaknessValue: number;
  /** The host chose to play without roles. */
  isWithoutRoles: boolean;
  scenes: EditorSceneDto[];
  gameState: GameStateDto;
  dice: GameDiceDto;
  generationSettings: GenerationSettings;
  addOns: GameAddOnsDto;
};
