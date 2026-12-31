import type {
  EndingTexts,
  SceneTexts,
  SkeletonEnding,
  SkeletonScene,
  SkeletonVariable,
} from "../types";

type Keyed<T, K extends keyof T> = Partial<T> & Pick<T, K>;

/** Whatever one AI answer contains: a full pass or only the fixed parts. */
export type SkeletonPatch = {
  masterNotes?: string;
  variables?: Keyed<SkeletonVariable, "key">[];
  endings?: Keyed<SkeletonEnding, "key">[];
  scenes?: Keyed<SkeletonScene, "sceneKey">[];
};

export type TextsPatch = {
  scenes?: Keyed<SceneTexts, "sceneKey">[];
  endings?: Keyed<EndingTexts, "key">[];
};
