export type VisibleSceneTask = {
  id: string;

  text: string;

  options?: string[];

  /** Checks behind `options`, in the same order. */
  optionIds?: string[];

  /** Who does the task. Filled only in the state sent to players. */
  rollerId?: string;

  /** Index in `options` picked on a player's phone. */
  chosenOption?: number;

  /** Filled only in the state sent to players. */
  isDone?: boolean;

  /** The roller has confirmed a way but not rolled yet. Filled only in the state sent to players. */
  canChangeWay?: boolean;

  /** Heroes whose help counts in the roll. Filled only in the state sent to players. */
  helperIds?: string[];

  /** One hero rolls and all the others help. Filled only in the state sent to players. */
  isGroupRoll?: boolean;

  /** Who does the other half of a pair of tasks. Filled only in the state sent to players. */
  partnerId?: string;

  /** The option this player advised. Filled only in the state sent to players. */
  ownVote?: number;

  /** Option index by player id; players get only `voteCounts`. */
  votes?: Record<string, number>;

  /** Votes per option. */
  voteCounts?: number[];

  /** Ids of the players who offer to help. */
  helpers?: string[];

  heroSlotId?: string;
};

export type VisibleSceneIllustration = {
  id: string;

  imageUrl: string;
};

export type ActiveSceneState = {
  sceneKey: string;

  sceneOrder: number;

  imageUrl?: string;

  text: string;

  textVisible: boolean;

  /** Stays true after the host hides the text again. */
  wasTextShown?: boolean;

  visibleTasks: VisibleSceneTask[];

  visibleIllustrations: VisibleSceneIllustration[];
};
