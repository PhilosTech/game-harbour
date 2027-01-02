import type {
  ChoiceOption,
  Condition,
  DifficultyLevel,
  Effect,
  HiddenRow,
  OutcomeMatch,
  RelationKind,
  RollMode,
  VariableKind,
  VariableValue,
} from "@/ecosystems/living-chronicles/game-state";
import type { AddOn } from "@/ecosystems/living-chronicles/add-ons/types";
import type { FocusHeroes } from "@/ecosystems/living-chronicles/types/game-state-dto";
import type { SceneType } from "@prisma/client";

/** AI answer format: pass A is the skeleton, pass B adds texts scene by scene. */
export const GENERATION_FORMAT_VERSION = 4;

export type GenerationLanguage = "ru" | "en";

export type GenerationParams = {
  level: DifficultyLevel;
  sceneCount: number;
  durationMinutes: number;
  /** Includes the fallback ending. */
  endingCount: number;
  variableCount: number;
  focusHeroes: FocusHeroes;
  languages: GenerationLanguage[];
  plot: string;
  wishes: string;
};

export type GenerationTrait = { key: string; labelRu: string; labelEn: string };

export type GenerationHero = {
  key: string;
  labelRu: string;
  labelEn: string;
  strengthRu: string;
  strengthEn: string;
  weaknessRu: string;
  weaknessEn: string;
};

export type GenerationSkill = { key: string; labelRu: string; labelEn: string };

/** Everything the host has set for the game; the only part of a prompt AI may take material from. */
export type GenerationGameData = {
  titleRu: string;
  titleEn: string;
  descriptionRu: string;
  descriptionEn: string;
  masterNotes: string;
  heroes: GenerationHero[];
  /** Shared traits; a hero's strength is addressed as "strength:<hero key>". */
  traits: GenerationTrait[];
  /** Skills the game already has. */
  skills: GenerationSkill[];
  /** Optional mechanics the host switched on. */
  addOns?: AddOn[];
};

export type SkeletonVariable = {
  key: string;
  kind: VariableKind;
  labelRu: string;
  labelEn: string;
  /** COUNTER only. */
  min: number | null;
  /** COUNTER only. */
  max: number | null;
  initial: VariableValue;
  /** CHOICE only. */
  options: ChoiceOption[] | null;
  visibleToPlayers: boolean;
};

export type SkeletonEnding = {
  key: string;
  titleRu: string;
  titleEn: string;
  /** Lower wins. */
  priority: number;
  conditions: Condition[];
  isFallback: boolean;
};

/** Every task ends in a roll (its checks) or a group decision (an outcome group named after it). */
export type SkeletonTask = {
  /** Unique within the scene. */
  key: string;
  /** Hero key; null = the whole group. */
  role: string | null;
};

export type SkeletonCheck = {
  group: string;
  /** SkeletonTask.key; checks of one task are alternative ways to do it. */
  task: string;
  /** The way, as offered to players. */
  labelRu: string;
  labelEn: string;
  mode: RollMode;
  die: number;
  /** Trait key or "strength:<hero key>"; null for SCALE. */
  trait: string | null;
  dc: number | null;
  /** Skill key; SKILL only. */
  requiredTag: string | null;
  /** Hero key; SKILL only. */
  favoredRole: string | null;
};

export type SkeletonOutcome = {
  /** Unique within the scene; exists only in the import format. */
  key: string;
  group: string;
  labelRu: string;
  labelEn: string;
  /** null = the host picks it, e.g. in a "choice" group. */
  match: OutcomeMatch | null;
  effects: Effect[];
};

export type SkeletonScene = {
  sceneKey: string;
  type: SceneType;
  titleRu: string;
  titleEn: string;
  summaryRu: string;
  summaryEn: string;
  /** Hero keys. */
  focusRoles: string[];
  tasks: SkeletonTask[];
  checks: SkeletonCheck[];
  outcomes: SkeletonOutcome[];
  illustrations: { labelRu: string; labelEn: string }[];
  isHazardous: boolean;
  /** Outcome texts are personal endings, shown after the epilogue. */
  hasPersonalEndings: boolean;
  /** Extended level only; empty = no hidden event. */
  hiddenTable: HiddenRow[];
};

/** role: hero key. */
export type SkeletonHeroTags = { role: string; tags: string[] };

export type SkeletonRelation = {
  roleA: string;
  roleB: string;
  kind: RelationKind;
  noteRu: string;
  noteEn: string;
};

export type GameSkeleton = {
  masterNotes: string;
  variables: SkeletonVariable[];
  endings: SkeletonEnding[];
  scenes: SkeletonScene[];
  skillTags: GenerationSkill[];
  heroTags: SkeletonHeroTags[];
  /** Extended level only. */
  relations: SkeletonRelation[];
};

export type SceneTexts = {
  sceneKey: string;
  contentRu: string;
  contentEn: string;
  hostOnlyNotes: string;
  /** key: SkeletonTask.key. */
  tasks: { key: string; textRu: string; textEn: string }[];
  outcomes: { key: string; textRu: string; textEn: string }[];
};

export type EndingTexts = {
  key: string;
  leaningRu: string;
  leaningEn: string;
  epilogueRu: string;
  epilogueEn: string;
};

/** Pass B parts collected so far; missing keys are still to be requested. */
export type GameTexts = {
  scenes: SceneTexts[];
  endings: EndingTexts[];
};

export type ImportSeverity = "error" | "warning";

/** One thing to fix in an AI answer, addressed by keys, e.g. "scene_04.outcomes.failure". */
export type ImportProblem = {
  severity: ImportSeverity;
  /** Stable code; UI text is looked up by it, never taken from `detail`. */
  code: string;
  path: string;
  /** Short English explanation for the AI fix request. */
  detail: string;
  /** Values for the UI message. */
  params?: Record<string, string | number>;
};
