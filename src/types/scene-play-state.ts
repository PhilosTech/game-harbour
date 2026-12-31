export type VisibleSceneTask = {
  id: string;

  text: string;

  options?: string[];

  /** Index in `options` picked on a player's phone. */
  chosenOption?: number;

  /** Filled only in the state sent to players. */
  isDone?: boolean;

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
