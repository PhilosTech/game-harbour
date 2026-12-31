import { STRENGTH_TRAIT_PREFIX, type DifficultyLevel } from "@/ecosystems/living-chronicles/game-state";
import type { GameSkeleton, ImportProblem } from "../types";
import type { ImportContext } from "./context";
import { problem } from "./problems";

export const DROPPED_PART_CODE = "extended_part_dropped";
const MAX_HAZARDOUS_SCENES = 3;

/** Relations and hidden events exist on the extended level only. */
export function dropExtendedParts(
  skeleton: GameSkeleton,
  level: DifficultyLevel,
): { skeleton: GameSkeleton; dropped: ImportProblem[] } {
  const hidden = skeleton.scenes.filter((scene) => scene.hiddenTable.length > 0).map((scene) => scene.sceneKey);
  const parts = [...(skeleton.relations.length > 0 ? ["relations"] : []), ...hidden.map((key) => `${key}.hiddenTable`)];
  if (level === "EXTENDED" || parts.length === 0) return { skeleton, dropped: [] };
  const keys = parts.join(", ");
  return {
    skeleton: { ...skeleton, relations: [], scenes: skeleton.scenes.map((scene) => ({ ...scene, hiddenTable: [] })) },
    dropped: [problem("warning", DROPPED_PART_CODE, "", `Not used on this level, removed: ${keys}`, { keys })],
  };
}

/** How many dice each skill check brings before the host adds help. */
function diceCounts(skeleton: GameSkeleton, level: DifficultyLevel): number[] {
  return skeleton.scenes.flatMap((scene) =>
    scene.checks
      .filter((check) => check.mode === "SKILL")
      .map((check) => {
        const isStrength = level === "EXTENDED" && Boolean(check.trait?.startsWith(STRENGTH_TRAIT_PREFIX));
        const hasBonus = isStrength || check.favoredRole !== null;
        const hasHindrance = scene.isHazardous || check.requiredTag !== null;
        return 1 + Number(hasBonus) + Number(hasHindrance);
      }),
  );
}

/** One line per kind of weakness in the dice design. */
export function diceWarnings(skeleton: GameSkeleton, { data, params }: ImportContext): ImportProblem[] {
  const isExtended = params.level === "EXTENDED";
  const hasDiceParts =
    skeleton.skillTags.length > 0 ||
    skeleton.relations.length > 0 ||
    skeleton.scenes.some((scene) => scene.isHazardous || scene.hiddenTable.length > 0);
  // A v2 answer has none of this and is not judged by it.
  if (!hasDiceParts) return [];

  const warnings: ImportProblem[] = [];
  const warn = (code: string, path: string, detail: string, params?: ImportProblem["params"]) =>
    warnings.push(problem("warning", code, path, detail, params));
  const list = (code: string, path: string, items: string[], detail: string) => {
    if (items.length > 0) warn(code, path, `${detail}: ${items.join(", ")}`, { keys: items.join(", ") });
  };

  if (skeleton.skillTags.length > 0) {
    const held = new Set(skeleton.heroTags.flatMap((item) => item.tags));
    const unheld = skeleton.skillTags.map((skill) => skill.key).filter((key) => !held.has(key));
    if (data.heroes.length > 0) list("skill_unheld", "heroTags", unheld, "No hero has these skills");
    const unskilled = data.heroes
      .map((hero) => hero.key)
      .filter((key) => !skeleton.heroTags.some((item) => item.role === key && item.tags.length > 0));
    list("hero_without_skills", "heroTags", unskilled, "These heroes have no skills");
  }

  const hazardous = skeleton.scenes.filter((scene) => scene.isHazardous).map((scene) => scene.sceneKey);
  if (hazardous.length === 0) warn("hazard_missing", "scenes", "No scene is hazardous, mark at least one");
  if (hazardous.length > MAX_HAZARDOUS_SCENES) {
    list("hazard_too_many", "scenes", hazardous, `Keep at most ${MAX_HAZARDOUS_SCENES} hazardous scenes`);
  }

  const counts = diceCounts(skeleton, params.level);
  if (counts.length > 1 && new Set(counts).size === 1) {
    warn("dice_count_flat", "scenes", "Every skill check rolls the same number of dice, vary it");
  }

  if (isExtended) {
    if (!skeleton.scenes.some((scene) => scene.hiddenTable.length > 0)) {
      warn("hidden_event_missing", "scenes", "No scene has a hidden event table");
    }
    const hasStrongDie =
      skeleton.relations.some((relation) => relation.kind === "BOND") ||
      skeleton.scenes.some((scene) =>
        scene.checks.some((check) => check.trait?.startsWith(STRENGTH_TRAIT_PREFIX)),
      );
    if (!hasStrongDie && data.heroes.length > 0) warn("strong_die_missing", "scenes", "No check uses a role's strength, so the d8 never appears");
  }
  return warnings;
}
