"use client";

import { useState } from "react";
import {
  HELP_BONUS,
  resolveStandInBonus,
  resolveTraitValue,
  SKILL_DIE_SIDES,
  STRENGTH_TRAIT_PREFIX,
  type CheckDefinition,
  type DiceOverride,
  type ModifierPlan,
} from "@/ecosystems/living-chronicles/game-state";
import { relationKindBetween, sortRollers } from "@/ecosystems/living-chronicles/lib/console/console-dice";
import { canUseItem, ITEM_DC_BONUS, twistDcShift } from "@/session-engine/room-add-ons";
import { buildHeroTraits, claimedHeroSlotIds, planDraftModifiers } from "@/session-engine/room-checks";
import type { RoomState } from "@/session-engine/room-events";
import type { CheckRequestDraft } from "@/session-engine/room-host-action-schema";

export const FREE_CHECK = "free";

export type RollPreview = {
  traitValue: number;
  helpBonus: number;
  weaknessPenalty: number;
  standInBonus: number;
  modifier: number;
  /** null = flat stage 1 bonuses. */
  plan: ModifierPlan | null;
};

export type RollSuggestion = {
  /** Who rolls when nobody took the role of the task. */
  standInId?: string | null;
  /** The way picked by the player, or used in the previous roll. */
  checkId?: string | null;
  /** Who made the previous roll of this task. */
  playerId?: string | null;
};

type Choice = {
  /** null until the host picks: scene checks may arrive after the form is mounted. */
  checkId: string | null;
  playerId: string | null;
  helperIds: string[];
  isGroupRoll: boolean;
  weaknessActive: boolean;
  freeTraitKey: string | null;
  freeDc: number | null;
  itemKey: string | null;
  /** Kept only for the check and roller it was made for. */
  override: { key: string; value: DiceOverride } | null;
};

function rollerFor(check: CheckDefinition | undefined, room: RoomState): string | null {
  // A check on a hero's strength is worth rolling only for that hero.
  const strengthOf = check?.traitKey?.startsWith(STRENGTH_TRAIT_PREFIX)
    ? check.traitKey.slice(STRENGTH_TRAIT_PREFIX.length)
    : null;
  const bound = check?.heroSlotId
    ? room.players.find((player) => player.character?.heroSlotId === check.heroSlotId)
    : room.players.find((player) => strengthOf !== null && buildHeroTraits(player, room.game).slotKey === strengthOf);
  return bound?.id ?? null;
}

/** Roll helper form: prefilled from the scene check, every field still editable by the host. */
export function useRollHelper(
  room: RoomState,
  sceneKey: string,
  checks: CheckDefinition[],
  suggested: RollSuggestion = {},
) {
  const firstCheckId =
    checks.find((check) => check.id === suggested.checkId)?.id ?? checks[0]?.id ?? FREE_CHECK;
  const [choice, setChoice] = useState<Choice>(() => ({
    checkId: null,
    playerId: null,
    helperIds: [],
    isGroupRoll: false,
    weaknessActive: false,
    freeTraitKey: null,
    freeDc: 12,
    itemKey: null,
    override: null,
  }));

  // A new scene brings new checks: fall back to the first one when the old id is gone.
  const checkId =
    choice.checkId !== null && (choice.checkId === FREE_CHECK || checks.some((check) => check.id === choice.checkId))
      ? choice.checkId
      : firstCheckId;
  const check = checks.find((item) => item.id === checkId);
  const boundRollerId = rollerFor(check, room);
  const isUnclaimedRole = Boolean(check?.heroSlotId) && boundRollerId === null;
  const chosenPlayerId = choice.playerId ?? suggested.playerId;
  const playerId =
    chosenPlayerId && room.players.some((player) => player.id === chosenPlayerId)
      ? chosenPlayerId
      : (boundRollerId ?? suggested.standInId ?? sortRollers(room.players, room.game, check?.requiredTag ?? null, check?.traitKey)[0]?.id ?? null);
  // A hero in conflict cannot help, even if ticked before the roller changed.
  const helperIds = choice.helperIds.filter(
    (id) => id !== playerId && relationKindBetween(room, playerId, id) !== "CONFLICT",
  );
  const overrideKey = `${checkId}:${playerId}`;
  const override = choice.override?.key === overrideKey ? choice.override.value : {};
  const traitKey = check ? check.traitKey : choice.freeTraitKey;
  const sides = check?.die ?? SKILL_DIE_SIDES;
  const isSkill = sides === SKILL_DIE_SIDES;
  const itemKey = isSkill && choice.itemKey && canUseItem(room, choice.itemKey) ? choice.itemKey : null;
  const baseDc = check ? check.dc : choice.freeDc;
  const dcShift = (isSkill ? twistDcShift(room, traitKey) : 0) - (itemKey ? ITEM_DC_BONUS : 0);
  const dc = baseDc === null ? null : Math.max(1, baseDc + dcShift);

  const buildPreview = (): RollPreview | null => {
    const player = room.players.find((item) => item.id === playerId);
    if (!player || !isSkill) return null;
    // The same plan the server builds from the draft.
    const plan = planDraftModifiers(
      { sceneKey, checkId: check?.id ?? null, playerId: player.id, helperPlayerIds: helperIds, traitKey, diceOverride: override },
      room,
    );
    const traitValue = plan?.strengthAsDie ? 0 : resolveTraitValue(traitKey, buildHeroTraits(player, room.game));
    const helpBonus = plan ? plan.helpBonus : helperIds.length > 0 ? HELP_BONUS : 0;
    const weaknessPenalty = choice.weaknessActive ? (player.character?.weaknessValue ?? 0) : 0;
    const standInBonus = resolveStandInBonus(check, claimedHeroSlotIds(room));
    const modifier = traitValue + helpBonus + standInBonus - weaknessPenalty;
    return { traitValue, helpBonus, weaknessPenalty, standInBonus, modifier, plan };
  };
  const preview = buildPreview();

  const setOverride = (patch: DiceOverride) =>
    setChoice((current) => ({ ...current, override: { key: overrideKey, value: { ...override, ...patch } } }));

  const update = (patch: Partial<Choice>) => setChoice((current) => ({ ...current, ...patch }));

  const buildDraft = (traitLabel: string | null, rolledByHost: boolean): CheckRequestDraft | null => {
    if (!playerId) return null;
    return {
      sceneKey,
      checkId: check?.id ?? null,
      group: check?.group ?? null,
      playerId,
      isGroupRoll: isSkill && choice.isGroupRoll,
      helperPlayerIds: isSkill ? helperIds : [],
      traitKey: isSkill ? traitKey : null,
      traitLabel: isSkill ? traitLabel : null,
      sides,
      dc: isSkill ? dc : null,
      weaknessActive: isSkill && choice.weaknessActive,
      ...(isSkill && preview?.plan ? { diceOverride: override } : {}),
      ...(itemKey ? { itemKey } : {}),
      rolledByHost,
    };
  };

  return {
    checkId,
    check,
    playerId,
    helperIds,
    isGroupRoll: choice.isGroupRoll,
    weaknessActive: choice.weaknessActive,
    traitKey,
    sides,
    isSkill,
    dc,
    itemKey,
    isUnclaimedRole,
    /** The task names its roller, so the host rarely needs to pick one. */
    hasBoundRoller: boundRollerId !== null,
    preview,
    override,
    setBonusOverride: (bonus: DiceOverride["bonus"]) => setOverride({ bonus }),
    setHindranceOverride: (hindrance: boolean) => setOverride({ hindrance }),
    selectCheck: (id: string) => setChoice((current) => ({ ...current, checkId: id, playerId: null, helperIds: [], weaknessActive: false, override: null, itemKey: null })),
    setPlayerId: (id: string) => update({ playerId: id, override: null }),
    toggleHelper: (id: string) =>
      update({ helperIds: helperIds.includes(id) ? helperIds.filter((item) => item !== id) : [...helperIds, id] }),
    setGroupRoll: (value: boolean) =>
      update({
        isGroupRoll: value,
        helperIds: value ? room.players.map((player) => player.id).filter((id) => id !== playerId) : [],
      }),
    setWeaknessActive: (value: boolean) => update({ weaknessActive: value }),
    setFreeTraitKey: (key: string | null) => update({ freeTraitKey: key }),
    setFreeDc: (value: number | null) => update({ freeDc: value }),
    setItemKey: (key: string | null) => update({ itemKey: key }),
    buildDraft,
  };
}

export type RollHelperState = ReturnType<typeof useRollHelper>;
