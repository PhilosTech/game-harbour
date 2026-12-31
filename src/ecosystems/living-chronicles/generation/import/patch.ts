import type {
  EndingTexts,
  GenerationSkill,
  SceneTexts,
  SkeletonEnding,
  SkeletonHeroTags,
  SkeletonRelation,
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
  skillTags?: GenerationSkill[];
  heroTags?: SkeletonHeroTags[];
  relations?: SkeletonRelation[];
};

export type TextsPatch = {
  scenes?: Keyed<SceneTexts, "sceneKey">[];
  endings?: Keyed<EndingTexts, "key">[];
};
