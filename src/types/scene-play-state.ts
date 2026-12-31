export type VisibleSceneTask = {
  id: string;

  text: string;

  options?: string[];

  /** Index in `options` picked on a player's phone. */
  chosenOption?: number;

  /** Filled only in the state sent to players. */
  isDone?: boolean;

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

  visibleTasks: VisibleSceneTask[];

  visibleIllustrations: VisibleSceneIllustration[];
};
