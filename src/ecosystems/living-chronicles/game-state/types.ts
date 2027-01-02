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
  /** GameSkillTag.key; a roller without it gets the hindrance die. */
  requiredTag?: string | null;
  /** This hero gets the bonus die unless the check already uses their strength. */
  favoredSlotId?: string | null;
  /** Task this check is a way to do; null or absent = a check of its own. */
  taskKey?: string | null;
  /** The way, as offered to players. */
  labelRu?: string;
  labelEn?: string;
};

/** Which modifier dice the game uses; `strongBonus` and `hiddenEvent` work on the extended level only. */
export type DiceConfig = {
  help: boolean;
  hindrance: boolean;
  strongBonus: boolean;
  hiddenEvent: boolean;
};

export type RelationKind = "CONFLICT" | "BOND";

export type HeroRelation = {
  slotAId: string;
  slotBId: string;
  kind: RelationKind;
};

/** Row of the hidden event table: rows cover 1..12, at most one counter effect of +1 or -1. */
export type HiddenRow = {
  min: number;
  max: number;
  textRu: string;
  textEn: string;
  effects: Effect[];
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
  /** Every skill check in the scene gets the hindrance die. */
  isHazardous?: boolean;
  /** null or absent = the scene has no hidden event. */
  hiddenTable?: HiddenRow[] | null;
};

export type HeroSlotRef = {
  id: string;
  key: string;
  /** GameSkillTag keys. */
  tags?: string[];
};

/** Everything validateGameState needs; also the shape AI import is checked against (stage 2). */
export type GameStateTemplate = {
  level: DifficultyLevel | null;
  variables: VariableDefinition[];
  endings: EndingDefinition[];
  traitKeys: string[];
  heroSlots: HeroSlotRef[];
  skillTags?: string[];
  relations?: HeroRelation[];
  scenes: SceneDefinition[];
};

/** "main" = SKILL d20, "scale" = SCALE d6/d10, the others modify a SKILL roll. */
export type DieRole = "main" | "scale" | "bonus" | "hindrance";

/** Why a die is in the roll; "host" = added by hand. */
export type DiceReason = "strength" | "bond" | "favored" | "help" | "missing_tag" | "hazard" | "host";

export type BonusDie = { sides: 4 | 8; reasons: DiceReason[] };

export type HindranceDie = { sides: 6; reasons: DiceReason[] };

export type ModifierPlan = {
  bonus: BonusDie | null;
  hindrance: HindranceDie | null;
  /** Flat part of the help that the bonus die does not cover. */
  helpBonus: number;
  /** The d8 replaces the flat strength value. */
  strengthAsDie: boolean;
};

/** Host's manual change of the plan; an absent field keeps the automatic die. */
export type DiceOverride = {
  bonus?: 4 | 8 | null;
  hindrance?: boolean;
};

export type RolledModifier = {
  sides: number;
  value: number;
  reasons: DiceReason[];
};

export type PlannedDie = {
  role: DieRole;
  sides: number;
};

export type RolledDie = PlannedDie & {
  value: number;
};

export type LocalizedLabel = { labelRu: string; labelEn: string };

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
  /** Present when the roller stands in for a role nobody took. */
  standInBonus?: number;
  /** The chosen way to do the task. */
  approach?: LocalizedLabel;
  /** Phone unavailable. */
  rolledByHost: boolean;
  /** GameItem.key spent on this roll. */
  itemKey?: string;
  /** Absent in SCALE rolls, in games without dice roles and in events stored before them: flat bonuses. */
  modifiers?: ModifierPlan;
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
  /** Present when the roller stood in for a role nobody took. */
  standInBonus?: number;
  /** Everything added to the main die: trait + help + stand-in bonus + bonus die - weakness - hindrance die. */
  modifier: number;
  bonus?: RolledModifier | null;
  hindrance?: RolledModifier | null;
  sides: number;
  natural: number;
  total: number;
  dc: number | null;
  /** null for SCALE; natural 20 / natural 1 override. */
  success: boolean | null;
  suggestedOutcomeId: string | null;
  /** GameItem.key spent on this roll. */
  itemKey?: string;
};

export type CheckVerdict = {
  requestId: string;
  playerId: string;
  /** Modifier dice first, the main die last and without a role. */
  dice: { sides: number; value: number; role?: "bonus" | "hindrance" }[];
  /** null for SCALE: players see only the dice. */
  success: boolean | null;
};

/** What a player receives instead of the pending CheckRequest. */
export type PlayerCheckPrompt = {
  requestId: string;
  playerId: string;
  traitLabel: string | null;
  approach?: LocalizedLabel;
  /** ["d20", "+d4", "-d6"] */
  dice: string[];
  modifiers?: { role: "bonus" | "hindrance"; sides: number; reasons: Exclude<DiceReason, "host">[] }[];
};
