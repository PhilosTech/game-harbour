import { SKILL_DIE_SIDES, type CheckDefinition, type CheckRequest } from "@/ecosystems/living-chronicles/game-state";
import { traitLabelFor } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import type { VisibleSceneTask } from "@/types/scene-play-state";
import { canUseItem, hasAddOn, ITEM_DC_BONUS, twistDcShift } from "./room-add-ons";
import { canHelp, planDraftModifiers, planError, validateCheckRequest, type PlanResult } from "./room-checks";
import type { RoomEventPayload, RoomState } from "./room-events";
import { findSceneGameData } from "./room-game";
import type { CheckRequestDraft, TaskRollSetup } from "./room-host-action-schema";

/** The player who does the task: picked by the host, otherwise the one who took its role. */
export function taskRollerId(state: RoomState, task: Pick<VisibleSceneTask, "id" | "heroSlotId">): string | null {
  const prepared = state.taskSetups[task.id]?.playerId;
  if (prepared && state.players.some((player) => player.id === prepared)) return prepared;
  if (!task.heroSlotId) return null;
  return state.players.find((player) => player.character?.heroSlotId === task.heroSlotId)?.id ?? null;
}

/** The roll for one way of a task; the console preview and the player's choice use the same one. */
export function buildTaskRollDraft(
  state: RoomState,
  sceneKey: string,
  check: CheckDefinition,
  setup: TaskRollSetup,
  rolledByHost = false,
): CheckRequestDraft {
  const { playerId, isGroupRoll } = setup;
  const isSkill = check.die === SKILL_DIE_SIDES;
  const others = state.players.map((player) => player.id).filter((id) => id !== playerId);
  const helperPlayerIds = !isSkill
    ? []
    : isGroupRoll
      ? others
      : others.filter((id) => setup.helperPlayerIds.includes(id) && canHelp(state, playerId, id));
  const { pendingCheck } = state;
  const isItemTaken = pendingCheck?.itemKey === setup.itemKey && pendingCheck?.playerId !== playerId;
  const itemKey =
    isSkill && setup.itemKey && !isItemTaken && canUseItem(state, setup.itemKey) ? setup.itemKey : undefined;
  const dcShift = twistDcShift(state, check.traitKey) - (itemKey ? ITEM_DC_BONUS : 0);

  const draft: CheckRequestDraft = {
    sceneKey,
    checkId: check.id,
    group: check.group,
    playerId,
    isGroupRoll: isSkill && isGroupRoll,
    helperPlayerIds,
    traitKey: isSkill ? check.traitKey : null,
    traitLabel: isSkill ? traitLabelFor(check.traitKey, state.game, state.lobby, setup.locale) : null,
    sides: check.die,
    dc: isSkill && check.dc !== null ? Math.max(1, check.dc + dcShift) : null,
    weaknessActive: isSkill && setup.weaknessActive,
    ...(itemKey ? { itemKey } : {}),
    rolledByHost,
  };
  const automatic = isSkill ? planDraftModifiers(draft, state) : null;
  if (!automatic) return draft;
  return {
    ...draft,
    diceOverride: {
      // A better bonus die the hero already has must not be replaced.
      ...(setup.help && !automatic.bonus ? { bonus: 4 as const } : {}),
      ...(setup.hindrance ? { hindrance: true } : {}),
    },
  };
}

/** The roll this player got for a way they chose; until it is made they may choose another one. */
export function findChangeableRoll(state: RoomState, task: VisibleSceneTask, playerId: string): CheckRequest | null {
  const { optionIds = [], chosenOption } = task;
  if (optionIds.length < 2 || chosenOption === undefined) return null;
  return (
    [state.pendingCheck, state.pairedCheck].find(
      (request) =>
        request?.playerId === playerId && !request.rolledByHost && request.checkId === optionIds[chosenOption],
    ) ?? null
  );
}

/** The player confirmed a way: the roll is asked for at once, with the conditions the host prepared. */
export function planWayRoll(
  state: RoomState,
  sceneKey: string,
  task: VisibleSceneTask,
  optionIndex: number,
  playerId: string,
  newId: () => string,
): PlanResult {
  const chosen: RoomEventPayload = { type: "task_way_chosen", taskId: task.id, optionIndex, playerId };
  const checkId = task.optionIds?.[optionIndex];
  const check = findSceneGameData(state.game, sceneKey)?.checks.find((item) => item.id === checkId);
  if (!check) return { ok: true, events: [chosen] };

  const { pendingCheck, pairedCheck } = state;
  if (pendingCheck && (!hasAddOn(state.game, "PAIR_TASKS") || pairedCheck || pendingCheck.playerId === playerId)) {
    return planError("Another roll is on");
  }
  const setup: TaskRollSetup = state.taskSetups[task.id] ?? {
    playerId,
    isGroupRoll: false,
    helperPlayerIds: [],
    weaknessActive: false,
    help: false,
    hindrance: false,
    locale: "ru",
  };
  const draft = buildTaskRollDraft(state, sceneKey, check, { ...setup, playerId });
  const validation = validateCheckRequest(draft, state, newId());
  if (!validation.ok) return validation;
  return {
    ok: true,
    events: [
      chosen,
      { type: "check_requested", request: validation.request, ...(pendingCheck ? { alongside: true } : {}) },
    ],
  };
}
