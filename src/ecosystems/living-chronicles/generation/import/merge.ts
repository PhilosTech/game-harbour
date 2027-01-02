import type {
  EndingTexts,
  GameSkeleton,
  GameTexts,
  SceneTexts,
  SkeletonEnding,
  SkeletonHeroTags,
  SkeletonScene,
  SkeletonVariable,
} from "../types";
import { normalizeKey, pairKey } from "./keys";
import type { SkeletonPatch, TextsPatch } from "./patch";

/** Replaces or appends by key, keeping the existing order. */
function mergeBy<T, P>(current: T[], patches: P[], keyOf: (item: T | P) => string, apply: (old: T | null, patch: P) => T) {
  const result = [...current];
  for (const patch of patches) {
    const index = result.findIndex((item) => keyOf(item) === keyOf(patch));
    if (index === -1) result.push(apply(null, patch));
    else result[index] = apply(result[index], patch);
  }
  return result;
}

// Missing required values get defaults that the checks reject.
const variableDefaults: Omit<SkeletonVariable, "key"> = {
  kind: "COUNTER",
  labelRu: "",
  labelEn: "",
  min: null,
  max: null,
  initial: "",
  options: null,
  visibleToPlayers: true,
};

const endingDefaults: Omit<SkeletonEnding, "key" | "priority"> = {
  titleRu: "",
  titleEn: "",
  conditions: [],
  isFallback: false,
};

const sceneDefaults: Omit<SkeletonScene, "sceneKey"> = {
  type: "STORY",
  titleRu: "",
  titleEn: "",
  summaryRu: "",
  summaryEn: "",
  focusRoles: [],
  tasks: [],
  checks: [],
  outcomes: [],
  illustrations: [],
  isHazardous: false,
  hasPersonalEndings: false,
  hiddenTable: [],
};

const sceneTextsDefaults: Omit<SceneTexts, "sceneKey"> = {
  contentRu: "",
  contentEn: "",
  hostOnlyNotes: "",
  tasks: [],
  outcomes: [],
};

const endingTextsDefaults: Omit<EndingTexts, "key"> = {
  leaningRu: "",
  leaningEn: "",
  epilogueRu: "",
  epilogueEn: "",
};

/** A scene sent whole replaces the old one; a partial one updates checks and outcomes item by item. */
function mergeScene(old: SkeletonScene | null, patch: NonNullable<SkeletonPatch["scenes"]>[number]): SkeletonScene {
  const isWhole = patch.type !== undefined && patch.tasks !== undefined && patch.checks !== undefined && patch.outcomes !== undefined;
  if (!old || isWhole) return { ...sceneDefaults, ...old, ...patch };
  return {
    ...old,
    ...patch,
    tasks: mergeBy(old.tasks, patch.tasks ?? [], (task) => task.key, (_, task) => task),
    checks: mergeBy(old.checks, patch.checks ?? [], (check) => check.group, (_, check) => check),
    outcomes: mergeBy(old.outcomes, patch.outcomes ?? [], (outcome) => outcome.key, (_, outcome) => outcome),
  };
}

function mergeSceneTexts(old: SceneTexts | null, patch: NonNullable<TextsPatch["scenes"]>[number]): SceneTexts {
  const hasContent = patch.contentRu !== undefined || patch.contentEn !== undefined;
  const isWhole = hasContent && patch.tasks !== undefined && patch.outcomes !== undefined;
  if (!old || isWhole) return { ...sceneTextsDefaults, ...old, ...patch };
  return {
    ...old,
    ...patch,
    tasks: mergeBy(old.tasks, patch.tasks ?? [], (task) => task.key, (_, task) => task),
    outcomes: mergeBy(old.outcomes, patch.outcomes ?? [], (outcome) => outcome.key, (_, outcome) => outcome),
  };
}

/** One entry per role: an answer listing a role twice means all of its skills. */
function uniteByRole(items: SkeletonHeroTags[]): SkeletonHeroTags[] {
  const byRole = new Map<string, SkeletonHeroTags>();
  for (const item of items) {
    const found = byRole.get(normalizeKey(item.role));
    const tags = [...new Set([...(found?.tags ?? []), ...item.tags])];
    byRole.set(normalizeKey(item.role), { role: item.role, tags });
  }
  return [...byRole.values()];
}

export function mergeSkeleton(current: GameSkeleton | null, patch: SkeletonPatch): GameSkeleton {
  const base = current ?? {
    masterNotes: "",
    variables: [],
    endings: [],
    scenes: [],
    skillTags: [],
    heroTags: [],
    relations: [],
  };
  return {
    masterNotes: patch.masterNotes || base.masterNotes,
    variables: mergeBy(base.variables, patch.variables ?? [], (item) => item.key, (old, item) => ({
      ...variableDefaults,
      ...old,
      ...item,
    })),
    endings: mergeBy(base.endings, patch.endings ?? [], (item) => item.key, (old, item) => ({
      ...endingDefaults,
      priority: base.endings.length + (patch.endings?.indexOf(item) ?? 0) + 1,
      ...old,
      ...item,
    })),
    scenes: mergeBy(base.scenes, patch.scenes ?? [], (item) => item.sceneKey, mergeScene),
    skillTags: mergeBy(base.skillTags, patch.skillTags ?? [], (item) => item.key, (_, item) => item),
    heroTags: mergeBy(base.heroTags, uniteByRole(patch.heroTags ?? []), (item) => normalizeKey(item.role), (_, item) => item),
    relations: mergeBy(base.relations, patch.relations ?? [], pairKey, (_, item) => item),
  };
}

export function mergeTexts(current: GameTexts, patch: TextsPatch): GameTexts {
  return {
    scenes: mergeBy(current.scenes, patch.scenes ?? [], (item) => item.sceneKey, mergeSceneTexts),
    endings: mergeBy(current.endings, patch.endings ?? [], (item) => item.key, (old, item) => ({
      ...endingTextsDefaults,
      ...old,
      ...item,
    })),
  };
}

/** Scenes and endings that still have to be requested in pass B. */
export function listMissingTexts(skeleton: GameSkeleton, texts: GameTexts) {
  const scenes = new Set(texts.scenes.map((scene) => scene.sceneKey));
  const endings = new Set(texts.endings.map((ending) => ending.key));
  return {
    sceneKeys: skeleton.scenes.map((scene) => scene.sceneKey).filter((key) => !scenes.has(key)),
    endingKeys: skeleton.endings.map((ending) => ending.key).filter((key) => !endings.has(key)),
  };
}
