import { mergeSkeleton, type SkeletonPatch } from "../import";
import type { GameSkeleton } from "../types";

/** A full skeleton replaces the draft (the only way to delete items); anything less is a fix. */
export function isReplacement(current: GameSkeleton, patch: SkeletonPatch): boolean {
  return Boolean(patch.variables?.length && patch.endings?.length) && (patch.scenes?.length ?? 0) >= current.scenes.length;
}

export function applySkeletonPatch(current: GameSkeleton | null, patch: SkeletonPatch) {
  if (!current || !isReplacement(current, patch)) {
    return { skeleton: mergeSkeleton(current, patch), isReplaced: false };
  }
  const skeleton = mergeSkeleton(null, patch);
  return { skeleton: { ...skeleton, masterNotes: skeleton.masterNotes || current.masterNotes }, isReplaced: true };
}
