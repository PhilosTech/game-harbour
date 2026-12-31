import type { Condition, Effect } from "@/ecosystems/living-chronicles/game-state";

/** Optional mechanics; a game without them plays by the base rules. */
export const ADD_ONS = [
  "PHONE_HELP",
  "PAIR_TASKS",
  "COSTLY_SUCCESS",
  "ECHOES",
  "TWIST",
  "PERSONAL_GOALS",
  "ITEMS",
  "BRANCHES",
] as const;

export type AddOn = (typeof ADD_ONS)[number];

/** These need content written for the game; the others are only rules. */
export const CONTENT_ADD_ONS = [
  "PAIR_TASKS",
  "ECHOES",
  "TWIST",
  "PERSONAL_GOALS",
  "ITEMS",
  "BRANCHES",
] as const satisfies readonly AddOn[];

/** A paragraph added to the scene text when every condition holds at the start of the scene. */
export type Echo = { conditions: Condition[]; textRu: string; textEn: string };

/** Mid-game event: its effects apply once, its difficulty changes last until the end. */
export type Twist = {
  textRu: string;
  textEn: string;
  effects: Effect[];
  /** GameTrait keys. */
  harderTrait: string | null;
  easierTrait: string | null;
};

export type SceneAddOns = {
  echoes: Echo[];
  twist: Twist | null;
  /** Two task keys done at the same time; empty = no pair. */
  pair: string[];
  /** The scene is one of two alternatives and opens only when these hold. */
  onlyIf: Condition[];
};

/** `role` is GameHeroSlot.key. */
export type PersonalGoal = { role: string; textRu: string; textEn: string; conditions: Condition[] };

/** Found when the task succeeds, then usable once in a later roll. */
export type GameItem = { key: string; labelRu: string; labelEn: string; sceneKey: string; taskKey: string };

export type GameAddOns = { goals: PersonalGoal[]; items: GameItem[] };

export type AddOnContent = GameAddOns & { scenes: (SceneAddOns & { sceneKey: string })[] };

export const EMPTY_SCENE_ADD_ONS: SceneAddOns = { echoes: [], twist: null, pair: [], onlyIf: [] };
export const EMPTY_GAME_ADD_ONS: GameAddOns = { goals: [], items: [] };

/** Content of a switched-off add-on is stored too, so switching it back on loses nothing. */
export type GameAddOnsDto = { addOns: AddOn[]; content: AddOnContent };
