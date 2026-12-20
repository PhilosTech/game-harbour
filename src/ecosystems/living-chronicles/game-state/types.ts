/** COUNTER -> number, FLAG -> boolean, CHOICE -> option key. */
export type VariableValue = number | boolean | string;

export type VariableKind = "COUNTER" | "FLAG" | "CHOICE";

export type VariableValues = Record<string, VariableValue>;

export type ChoiceOption = {
  key: string;
  labelRu: string;
  labelEn: string;
};

export type VariableDefinition = {
  key: string;
  kind: VariableKind;
  /** COUNTER only. */
  minValue: number | null;
  /** COUNTER only. */
  maxValue: number | null;
  initialValue: VariableValue;
  /** CHOICE only. */
  options: ChoiceOption[] | null;
};

export type Effect =
  | { variableKey: string; op: "add"; value: number }
  | { variableKey: string; op: "set"; value: VariableValue };

export type ConditionOp = "eq" | "neq" | "gte" | "lte" | "gt" | "lt";

export type Condition = {
  variableKey: string;
  op: ConditionOp;
  value: VariableValue;
};

export type CheckResult = "success" | "failure";

export type OutcomeMatch = { result: CheckResult } | { min: number; max: number };

/** Same shape as HostPlayerNotesState in src/hooks/use-host-player-notes.ts. */
export type HostNotesState = Record<string, string[][]>;

export type RollMode = "SKILL" | "SCALE";

export type DifficultyLevel = "STANDARD" | "EXTENDED";

export type EndingDefinition = {
  key: string;
  /** Priority: lower wins. */
  order: number;
  conditions: Condition[];
  isFallback: boolean;
};

export type CheckDefinition = {
  id: string;
  order: number;
  group: string;
  mode: RollMode;
  die: number;
  /** GameTrait.key or "strength:<heroSlotKey>"; null for SCALE. */
  traitKey: string | null;
  /** SKILL only. */
  dc: number | null;
  /** null = host chooses the roller. */
  heroSlotId: string | null;
};

export type OutcomeDefinition = {
  id: string;
  order: number;
  group: string;
  match: OutcomeMatch | null;
  effects: Effect[];
};

export type SceneDefinition = {
  key: string;
  checks: CheckDefinition[];
  outcomes: OutcomeDefinition[];
};

export type HeroSlotRef = {
  id: string;
  key: string;
};

/** Everything validateGameState needs; also the shape AI import is checked against (stage 2). */
export type GameStateTemplate = {
  level: DifficultyLevel | null;
  variables: VariableDefinition[];
  endings: EndingDefinition[];
  traitKeys: string[];
  heroSlots: HeroSlotRef[];
  scenes: SceneDefinition[];
};

/**
 * Stage 1 only uses "main" (SKILL d20) and "scale" (SCALE d6/d10).
 * Stage 3 extends this union with modifier dice ("bonus", "hindrance", "hidden").
 */
export type DieRole = "main" | "scale";

export type PlannedDie = {
  role: DieRole;
  sides: number;
};

export type RolledDie = PlannedDie & {
  value: number;
};

export type CheckRequest = {
  requestId: string;
  sceneKey: string;
  /** null = free check without template data. */
  checkId: string | null;
  group: string | null;
  /** Roller; for a group roll - the leader chosen by host. */
  playerId: string;
  isGroupRoll: boolean;
  /** Help bonus applies once regardless of count. */
  helperPlayerIds: string[];
  traitKey: string | null;
  traitLabel: string | null;
  sides: number;
  dc: number | null;
  weaknessActive: boolean;
  /** Phone unavailable. */
  rolledByHost: boolean;
};

export type CheckRoll = {
  requestId: string;
  sceneKey: string;
  group: string | null;
  playerId: string;
  /** null for SCALE. */
  traitLabel: string | null;
  traitValue: number;
  helpBonus: number;
  weaknessPenalty: number;
  /** trait + help - weakness. */
  modifier: number;
  sides: number;
  natural: number;
  total: number;
  dc: number | null;
  /** null for SCALE; natural 20 / natural 1 override. */
  success: boolean | null;
  suggestedOutcomeId: string | null;
};

export type CheckVerdict = {
  requestId: string;
  playerId: string;
  dice: { sides: number; value: number }[];
  /** null for SCALE: players see only the dice. */
  success: boolean | null;
};

/** What a player receives instead of the pending CheckRequest. */
export type PlayerCheckPrompt = {
  requestId: string;
  playerId: string;
  traitLabel: string | null;
  /** ["d20"]; stage 3 adds modifier dice. */
  dice: string[];
};
