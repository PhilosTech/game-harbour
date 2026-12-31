import { mergeSkeleton, type SkeletonPatch } from "../import";
import type { GameSkeleton } from "../types";

type ExpectedCounts = { endingCount: number; variableCount: number };

/**
 * A full skeleton replaces the draft (the only way to delete items); anything less is a fix.
 * Lists may shrink only down to the requested counts, so a fix never drops what it left out.
 */
export function isReplacement(current: GameSkeleton, patch: SkeletonPatch, expected: ExpectedCounts): boolean {
  const covers = (sent: number, had: number, wanted: number) => sent > 0 && sent >= Math.min(had, wanted);
  return (
    covers(patch.variables?.length ?? 0, current.variables.length, expected.variableCount) &&
    covers(patch.endings?.length ?? 0, current.endings.length, expected.endingCount) &&
    (patch.scenes?.length ?? 0) >= current.scenes.length
  );
}

export function applySkeletonPatch(current: GameSkeleton | null, patch: SkeletonPatch, expected: ExpectedCounts) {
  if (!current || !isReplacement(current, patch, expected)) {
    return { skeleton: mergeSkeleton(current, patch), isReplaced: false };
  }
  const skeleton = mergeSkeleton(null, patch);
  return { skeleton: { ...skeleton, masterNotes: skeleton.masterNotes || current.masterNotes }, isReplaced: true };
}
