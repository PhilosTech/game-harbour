import { mergeSkeleton, type SkeletonPatch } from "../import";
import { normalizeKey } from "../import/keys";
import { skillRange } from "../prompt/limits";
import type { GameSkeleton } from "../types";

type ExpectedCounts = { sceneCount: number; endingCount: number; variableCount: number; heroKeys?: string[] };

/** A list may shrink only down to the requested count. */
const covers = (sent: number, had: number, wanted: number) => sent >= Math.min(had, wanted);

/** Skills, hero skills and relations may be left out; a sent list must not lose valid entries. */
function coversDiceParts(current: GameSkeleton, patch: SkeletonPatch, heroKeys: string[] | undefined): boolean {
  const heroes = heroKeys ? new Set(heroKeys.map(normalizeKey)) : null;
  const isHero = (role: string) => !heroes || heroes.has(normalizeKey(role));
  const heroTags = current.heroTags.filter((item) => isHero(item.role)).length;
  const relations = current.relations.filter(
    ({ roleA, roleB }) => roleA !== roleB && isHero(roleA) && isHero(roleB),
  ).length;
  return (
    (!patch.skillTags || covers(patch.skillTags.length, current.skillTags.length, skillRange(heroes?.size ?? 0).min)) &&
    (!patch.heroTags || covers(patch.heroTags.length, heroTags, heroes?.size ?? heroTags)) &&
    (!patch.relations || covers(patch.relations.length, relations, 1))
  );
}

/**
 * A full skeleton replaces the draft (the only way to delete items); anything less is a fix.
 * Lists may shrink only down to the requested counts, so a fix never drops what it left out.
 */
export function isReplacement(current: GameSkeleton, patch: SkeletonPatch, expected: ExpectedCounts): boolean {
  const full = (sent: number, had: number, wanted: number) => sent > 0 && covers(sent, had, wanted);
  return (
    full(patch.variables?.length ?? 0, current.variables.length, expected.variableCount) &&
    full(patch.endings?.length ?? 0, current.endings.length, expected.endingCount) &&
    full(patch.scenes?.length ?? 0, current.scenes.length, expected.sceneCount) &&
    coversDiceParts(current, patch, expected.heroKeys)
  );
}

export function applySkeletonPatch(current: GameSkeleton | null, patch: SkeletonPatch, expected: ExpectedCounts) {
  if (!current || !isReplacement(current, patch, expected)) {
    return { skeleton: mergeSkeleton(current, patch), isReplaced: false };
  }
  const skeleton = mergeSkeleton(null, {
    ...patch,
    skillTags: patch.skillTags ?? current.skillTags,
    heroTags: patch.heroTags ?? current.heroTags,
    relations: patch.relations ?? current.relations,
  });
  return { skeleton: { ...skeleton, masterNotes: skeleton.masterNotes || current.masterNotes }, isReplaced: true };
}

/** Fills the parts an older stored draft does not have; the checks then ask for what is missing. */
export function upgradeSkeleton(stored: GameSkeleton): GameSkeleton {
  return mergeSkeleton(null, {
    ...stored,
    scenes: stored.scenes.map((scene) => ({
      ...scene,
      checks: scene.checks.map((check) => ({
        ...check,
        task: check.task ?? "",
        labelRu: check.labelRu ?? "",
        labelEn: check.labelEn ?? "",
        requiredTag: check.requiredTag ?? null,
        favoredRole: check.favoredRole ?? null,
      })),
    })),
  });
}
