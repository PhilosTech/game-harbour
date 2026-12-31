import {
  SCALE_DIE_SIDES_BY_LEVEL,
  SKILL_DIE_SIDES,
  type DifficultyLevel,
  type RollMode,
} from "@/ecosystems/living-chronicles/game-state";
import { newClientId, type EditorRow } from "@/ecosystems/living-chronicles/lib/editor-rows";
import type { SceneCheckDto } from "@/ecosystems/living-chronicles/types/game-state-dto";

export const DEFAULT_DC = 12;

/** Fields that depend on the mode: SKILL is d20 + trait vs DC, SCALE is a bare die of the game level. */
export function checkModeFields(mode: RollMode, level: DifficultyLevel) {
  return mode === "SKILL"
    ? { mode, die: SKILL_DIE_SIDES, dc: DEFAULT_DC }
    : { mode, die: SCALE_DIE_SIDES_BY_LEVEL[level], dc: null, traitKey: null, requiredTag: null, favoredSlotId: null };
}

/** New check; copies roll settings from `template` (e.g. the scene's first check). */
export function newCheck(
  group: string,
  taskKey: string | null,
  template?: Pick<SceneCheckDto, "mode" | "die" | "traitKey" | "dc" | "requiredTag">,
) {
  const check: EditorRow<SceneCheckDto> = {
    clientId: newClientId(),
    group,
    mode: template?.mode ?? "SKILL",
    die: template?.die ?? SKILL_DIE_SIDES,
    traitKey: template?.traitKey ?? null,
    dc: template ? template.dc : DEFAULT_DC,
    // The server copies the hero of the task.
    heroSlotId: null,
    taskKey,
    labelRu: "",
    labelEn: "",
    requiredTag: template?.requiredTag ?? null,
    favoredSlotId: null,
  };
  return check;
}
