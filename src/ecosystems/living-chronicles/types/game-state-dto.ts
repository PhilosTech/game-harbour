import type { GenerationParams } from "@/ecosystems/living-chronicles/generation/types";
import type {
  ChoiceOption,
  Condition,
  DifficultyLevel,
  Effect,
  OutcomeMatch,
  RollMode,
  ValidationCode,
  VariableKind,
  VariableValue,
} from "@/ecosystems/living-chronicles/game-state";

export type GameVariableDto = {
  id: string;
  key: string;
  labelRu: string;
  labelEn: string;
  kind: VariableKind;
  minValue: number | null;
  maxValue: number | null;
  initialValue: VariableValue;
  options: ChoiceOption[];
  visibleToPlayers: boolean;
};

export type GameEndingDto = {
  id: string;
  key: string;
  titleRu: string;
  titleEn: string;
  conditions: Condition[];
  isFallback: boolean;
  leaningRu: string;
  leaningEn: string;
  epilogueRu: string;
  epilogueEn: string;
};

export type SceneCheckDto = {
  id: string;
  group: string;
  mode: RollMode;
  die: number;
  traitKey: string | null;
  dc: number | null;
  heroSlotId: string | null;
};

export type SceneOutcomeDto = {
  id: string;
  group: string;
  labelRu: string;
  labelEn: string;
  match: OutcomeMatch | null;
  textRu: string;
  textEn: string;
  effects: Effect[];
};

export type FocusHeroes = "ONE" | "FEW" | "MOST" | "ALL";

/** Stored generation form values; the same shape the prompt builders take. */
export type GenerationSettings = GenerationParams;

export type ValidationIssueDto = {
  code: ValidationCode;
  path: string;
  /** Set when the issue sits inside a scene. */
  sceneKey: string | null;
};

export type GameStateDto = {
  variables: GameVariableDto[];
  endings: GameEndingDto[];
  warnings: ValidationIssueDto[];
};

/** Hero slot / trait reference the scene editor picks from. */
export type EditorRef = {
  id: string;
  key: string;
  labelRu: string;
  labelEn: string;
};

export type EditorSceneDto = {
  id: string;
  sceneKey: string;
  order: number;
  type: "STORY" | "CHECK" | "NOTE";
  contentRu: string;
  contentEn: string;
  hostOnlyNotes: string | null;
  imageUrl: string | null;
  tasks: { id: string; order: number; textRu: string; textEn: string; heroSlotId: string | null }[];
  illustrations: { id: string; order: number; imageUrl: string | null; labelRu: string; labelEn: string }[];
  checks: SceneCheckDto[];
  outcomes: SceneOutcomeDto[];
};

/** Saved game data the scene editor picks from. */
export type SceneEditorContext = {
  variables: GameVariableDto[];
  heroSlots: EditorRef[];
  traits: EditorRef[];
  level: DifficultyLevel;
};
