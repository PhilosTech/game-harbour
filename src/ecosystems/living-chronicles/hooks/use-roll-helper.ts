"use client";

import { useState } from "react";
import { SKILL_DIE_SIDES, type CheckDefinition, type DiceOverride } from "@/ecosystems/living-chronicles/game-state";
import { previewRoll, relationKindBetween, sortRollers, type RollPreview } from "@/ecosystems/living-chronicles/lib/console/console-dice";
import type { RoomState } from "@/session-engine/room-events";
import type { CheckRequestDraft } from "@/session-engine/room-host-action-schema";

/** What the shared roll controls need, for a free roll as well as for a task. */
export type RollControls = {
  /** Absent in a roll the script does not have. */
  check?: CheckDefinition;
  playerId: string | null;
  isSkill: boolean;
  isGroupRoll: boolean;
  helperIds: string[];
  weaknessActive: boolean;
  traitKey: string | null;
  preview: RollPreview | null;
  /** The task names its roller, so the host rarely needs to pick one. */
  hasBoundRoller: boolean;
  setPlayerId: (id: string) => void;
  setGroupRoll: (value: boolean) => void;
  toggleHelper: (id: string) => void;
  setWeaknessActive: (value: boolean) => void;
};

type Choice = {
  playerId: string | null;
  helperIds: string[];
  isGroupRoll: boolean;
  weaknessActive: boolean;
  traitKey: string | null;
  dc: number | null;
  /** Kept only for the roller it was made for. */
  override: { playerId: string | null; value: DiceOverride } | null;
};

/** The form of a roll the script does not have: the host fills in every field. */
export function useRollHelper(room: RoomState, sceneKey: string) {
  const [choice, setChoice] = useState<Choice>({
    playerId: null,
    helperIds: [],
    isGroupRoll: false,
    weaknessActive: false,
    traitKey: null,
    dc: 12,
    override: null,
  });
  const update = (patch: Partial<Choice>) => setChoice((current) => ({ ...current, ...patch }));

  const playerId = room.players.some((player) => player.id === choice.playerId)
    ? choice.playerId
    : (sortRollers(room.players, room.game, null)[0]?.id ?? null);
  // A hero in conflict cannot help, even if ticked before the roller changed.
  const helperIds = choice.helperIds.filter(
    (id) => id !== playerId && relationKindBetween(room, playerId, id) !== "CONFLICT",
  );
  const override = choice.override?.playerId === playerId ? choice.override.value : {};
  const setOverride = (patch: DiceOverride) => update({ override: { playerId, value: { ...override, ...patch } } });

  const buildDraft = (traitLabel: string | null, rolledByHost: boolean): CheckRequestDraft | null =>
    playerId
      ? {
          sceneKey,
          checkId: null,
          group: null,
          playerId,
          isGroupRoll: choice.isGroupRoll,
          helperPlayerIds: helperIds,
          traitKey: choice.traitKey,
          traitLabel,
          sides: SKILL_DIE_SIDES,
          dc: choice.dc,
          weaknessActive: choice.weaknessActive,
          diceOverride: override,
          rolledByHost,
        }
      : null;
  const draft = buildDraft(null, false);

  return {
    playerId,
    helperIds,
    isGroupRoll: choice.isGroupRoll,
    weaknessActive: choice.weaknessActive,
    traitKey: choice.traitKey,
    sides: SKILL_DIE_SIDES,
    isSkill: true,
    dc: choice.dc,
    hasBoundRoller: false,
    preview: draft ? previewRoll(room, draft) : null,
    override,
    setBonusOverride: (bonus: DiceOverride["bonus"]) => setOverride({ bonus }),
    setHindranceOverride: (hindrance: boolean) => setOverride({ hindrance }),
    setPlayerId: (id: string) => update({ playerId: id, override: null }),
    toggleHelper: (id: string) =>
      update({ helperIds: helperIds.includes(id) ? helperIds.filter((item) => item !== id) : [...helperIds, id] }),
    setGroupRoll: (value: boolean) =>
      update({
        isGroupRoll: value,
        helperIds: value ? room.players.map((player) => player.id).filter((id) => id !== playerId) : [],
      }),
    setWeaknessActive: (value: boolean) => update({ weaknessActive: value }),
    setFreeTraitKey: (key: string | null) => update({ traitKey: key }),
    setFreeDc: (value: number | null) => update({ dc: value }),
    buildDraft,
  } satisfies RollControls & Record<string, unknown>;
}

export type RollHelperState = ReturnType<typeof useRollHelper>;
