import {
  EMPTY_SCENE_ADD_ONS,
  type AddOn,
  type Echo,
  type GameItem,
  type PersonalGoal,
  type SceneAddOns,
  type Twist,
} from "@/ecosystems/living-chronicles/add-ons/types";
import { isConditionMet, type Condition } from "@/ecosystems/living-chronicles/game-state";
import type { RoomEventPayload, RoomState } from "./room-events";
import { findSceneGameData, transitionNarrationId, type RoomGameData } from "./room-game";

/** An item makes one roll this much easier. */
export const ITEM_DC_BONUS = 4;
/** After the twist, rolls on its two traits change by this much. */
export const TWIST_DC_SHIFT = 2;

export function hasAddOn(game: Pick<RoomGameData, "addOns">, addOn: AddOn): boolean {
  return game.addOns?.includes(addOn) ?? false;
}

function sceneAddOns(game: RoomGameData, sceneKey: string): SceneAddOns {
  return findSceneGameData(game, sceneKey)?.addOns ?? EMPTY_SCENE_ADD_ONS;
}

const areMet = (conditions: Condition[], { variables }: RoomState) =>
  conditions.every((condition) => isConditionMet(condition, variables[condition.variableKey]));

/** Paragraphs the group's earlier decisions add to the scene. */
export function listEchoes(state: RoomState, sceneKey: string): Echo[] {
  if (!hasAddOn(state.game, "ECHOES")) return [];
  return sceneAddOns(state.game, sceneKey).echoes.filter((echo) => areMet(echo.conditions, state));
}

export function findPair(game: RoomGameData, sceneKey: string): string[] {
  return hasAddOn(game, "PAIR_TASKS") ? sceneAddOns(game, sceneKey).pair : [];
}

/** False for the alternative scene the group's decision did not open. */
export function isSceneOpen(state: RoomState, sceneKey: string): boolean {
  if (!hasAddOn(state.game, "BRANCHES")) return true;
  const { onlyIf } = sceneAddOns(state.game, sceneKey);
  if (onlyIf.length === 0) return true;
  const scenes = [...state.game.scenes].sort((a, b) => a.order - b.order);
  const previous = scenes[scenes.findIndex((scene) => scene.sceneKey === sceneKey) - 1];
  // The other branch may have changed the variable: having played it closes this one for good.
  const isOtherPlayed =
    Boolean(previous?.addOns?.onlyIf.length) &&
    (state.completedSceneKeys.includes(previous.sceneKey) || state.activeScene?.sceneKey === previous.sceneKey);
  return !isOtherPlayed && areMet(onlyIf, state);
}

export function findTwist(game: RoomGameData, sceneKey: string): Twist | null {
  return hasAddOn(game, "TWIST") ? sceneAddOns(game, sceneKey).twist : null;
}

export const twistNarrationId = (sceneKey: string) => transitionNarrationId(sceneKey, "twist");

/** The twist_applied entry still in force; undo takes it back. */
export function findAppliedTwist(state: RoomState) {
  const entry = state.journal.findLast((item) => item.kind === "twist_applied" && !item.undone);
  return entry?.kind === "twist_applied" ? entry : null;
}

export function planTwist(
  state: RoomState,
  sceneKey: string,
): { ok: true; events: RoomEventPayload[] } | { ok: false; error: string } {
  if (state.activeScene?.sceneKey !== sceneKey) return { ok: false, error: "Scene is not active" };
  const twist = findTwist(state.game, sceneKey);
  if (!twist) return { ok: false, error: "This scene has no twist" };
  if (findAppliedTwist(state)) return { ok: false, error: "The twist has already happened" };
  return {
    ok: true,
    events: [
      { type: "twist_applied", sceneKey, effects: twist.effects },
      {
        type: "narration_visibility",
        narrationId: twistNarrationId(sceneKey),
        kind: "transition",
        textRu: twist.textRu,
        textEn: twist.textEn,
        visible: true,
      },
    ],
  };
}

export type FoundItem = { item: GameItem; isUsed: boolean };

/** Items the group has earned; an undone roll gives its item back. */
export function listFoundItems(state: RoomState): FoundItem[] {
  if (!hasAddOn(state.game, "ITEMS")) return [];
  const applied = state.journal.flatMap((entry) => (entry.kind === "outcome_applied" && !entry.undone ? [entry] : []));
  const settledRolls = new Set(applied.map((entry) => entry.checkEventId));
  const spent = new Set(
    state.journal.flatMap((entry) =>
      entry.kind === "check_rolled" && entry.check.itemKey && settledRolls.has(entry.eventId) ? [entry.check.itemKey] : [],
    ),
  );
  const isFound = ({ sceneKey, taskKey }: GameItem) => {
    const scene = findSceneGameData(state.game, sceneKey);
    const groups = scene?.checks.filter((check) => check.taskKey === taskKey).map((check) => check.group) ?? [];
    return applied.some((entry) => {
      if (entry.sceneKey !== sceneKey || !groups.includes(entry.group)) return false;
      const match = scene?.outcomes.find((outcome) => outcome.id === entry.outcomeId)?.match;
      return Boolean(match && "result" in match && match.result === "success");
    });
  };
  return (state.game.items ?? []).filter(isFound).map((item) => ({ item, isUsed: spent.has(item.key) }));
}

export function canUseItem(state: RoomState, itemKey: string): boolean {
  return listFoundItems(state).some(({ item, isUsed }) => item.key === itemKey && !isUsed);
}

/** How much the twist changes the difficulty of rolls on this trait. */
export function twistDcShift(state: RoomState, traitKey: string | null): number {
  const applied = traitKey ? findAppliedTwist(state) : null;
  const twist = applied ? findTwist(state.game, applied.sceneKey) : null;
  if (!twist) return 0;
  if (twist.harderTrait === traitKey) return TWIST_DC_SHIFT;
  return twist.easierTrait === traitKey ? -TWIST_DC_SHIFT : 0;
}

export type GoalProgress = { goal: PersonalGoal; heroSlotId: string; isMet: boolean };

/** Goals of the heroes who are at the table. */
export function listGoals(state: RoomState): GoalProgress[] {
  if (!hasAddOn(state.game, "PERSONAL_GOALS")) return [];
  const claimed = new Set(state.players.map((player) => player.character?.heroSlotId));
  return (state.game.goals ?? []).flatMap((goal) => {
    const slot = state.game.heroSlots.find((item) => item.key === goal.role);
    return slot && claimed.has(slot.id) ? [{ goal, heroSlotId: slot.id, isMet: areMet(goal.conditions, state) }] : [];
  });
}
