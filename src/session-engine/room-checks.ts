import {
  buildCheckRoll,
  DEFAULT_LEVEL,
  planCheckDice,
  rollPlannedDice,
  SCALE_DIE_SIDES_BY_LEVEL,
  SKILL_DIE_SIDES,
  STRENGTH_TRAIT_PREFIX,
  toCheckVerdict,
  type CheckRequest,
  type HeroTraits,
} from "@/ecosystems/living-chronicles/game-state";
import type { CheckRequestDraft } from "./room-host-action-schema";
import type { PlayerSnapshot, RoomEventPayload, RoomState } from "./room-events";
import { findSceneGameData, type RoomGameData } from "./room-game";

export type PlanResult =
  | { ok: true; events: RoomEventPayload[] }
  | { ok: false; error: string };

export function planError(error: string): PlanResult {
  return { ok: false, error };
}

/** Maps the player's rolled traits (by trait id) to trait keys used by checks. */
export function buildHeroTraits(
  player: PlayerSnapshot,
  game: RoomGameData,
): HeroTraits {
  const character = player.character;
  const slotKey =
    game.heroSlots.find((slot) => slot.id === character?.heroSlotId)?.key ??
    null;
  const traits: Record<string, number> = {};
  for (const rolled of character?.rolledTraits ?? []) {
    const key = game.traits.find((trait) => trait.id === rolled.traitId)?.key;
    if (key) traits[key] = rolled.value;
  }
  return {
    slotKey,
    strengthValue: character?.strengthValue ?? 0,
    traits,
  };
}

function isKnownTraitKey(traitKey: string, game: RoomGameData): boolean {
  if (traitKey.startsWith(STRENGTH_TRAIT_PREFIX)) {
    const slotKey = traitKey.slice(STRENGTH_TRAIT_PREFIX.length);
    return game.heroSlots.some((slot) => slot.key === slotKey);
  }
  return game.traits.some((trait) => trait.key === traitKey);
}

function scaleSides(game: RoomGameData): number {
  return SCALE_DIE_SIDES_BY_LEVEL[game.level ?? DEFAULT_LEVEL];
}

export type CheckRequestValidation =
  | { ok: true; request: CheckRequest }
  | { ok: false; error: string };

/**
 * Validates the host's draft against the room and normalises it: a template check
 * fixes group and die; SCALE drops trait, DC, weakness and helpers.
 */
export function validateCheckRequest(
  draft: CheckRequestDraft,
  state: RoomState,
  requestId: string,
): CheckRequestValidation {
  if (state.phase !== "ACTIVE") return { ok: false, error: "Game is not active" };
  if (state.activeScene?.sceneKey !== draft.sceneKey) {
    return { ok: false, error: "Scene is not active" };
  }

  const playerIds = new Set(state.players.map((player) => player.id));
  if (!playerIds.has(draft.playerId)) return { ok: false, error: "Player not found" };
  if (draft.helperPlayerIds.some((helperId) => !playerIds.has(helperId))) {
    return { ok: false, error: "Helper not found" };
  }

  let group: string | null = null;
  if (draft.checkId !== null) {
    const check = findSceneGameData(state.game, draft.sceneKey)?.checks.find(
      (item) => item.id === draft.checkId,
    );
    if (!check) return { ok: false, error: "Check not found" };
    if (check.die !== draft.sides) return { ok: false, error: "Invalid die" };
    group = check.group;
  }

  const isSkill = draft.sides === SKILL_DIE_SIDES;
  if (!isSkill && draft.sides !== scaleSides(state.game)) {
    return { ok: false, error: "Invalid die" };
  }
  if (isSkill && draft.traitKey !== null && !isKnownTraitKey(draft.traitKey, state.game)) {
    return { ok: false, error: "Unknown trait" };
  }

  const helperPlayerIds = isSkill
    ? [...new Set(draft.helperPlayerIds)].filter((helperId) => helperId !== draft.playerId)
    : [];

  return {
    ok: true,
    request: {
      requestId,
      sceneKey: draft.sceneKey,
      checkId: draft.checkId,
      group,
      playerId: draft.playerId,
      isGroupRoll: isSkill && draft.isGroupRoll,
      helperPlayerIds,
      traitKey: isSkill ? draft.traitKey : null,
      traitLabel: isSkill ? draft.traitLabel : null,
      sides: draft.sides,
      dc: isSkill ? draft.dc : null,
      weaknessActive: isSkill && draft.weaknessActive,
      rolledByHost: draft.rolledByHost,
    },
  };
}

/** `rng` returns a float in [0, 1), like Math.random. */
export function rollNatural(request: CheckRequest, rng: () => number): number {
  return rollPlannedDice(planCheckDice(request), rng)[0].value;
}

/** Server-side roll: one `check_rolled` (host-only numbers) and one public `check_verdict`. */
export function planCheckRoll(
  state: RoomState,
  request: CheckRequest,
  natural: number,
): PlanResult {
  const player = state.players.find((entry) => entry.id === request.playerId);
  if (!player) return planError("Player not found");

  const check = buildCheckRoll({
    request,
    natural,
    hero: buildHeroTraits(player, state.game),
    weaknessValue: player.character?.weaknessValue ?? 0,
    outcomes: findSceneGameData(state.game, request.sceneKey)?.outcomes ?? [],
  });

  return {
    ok: true,
    events: [
      { type: "check_rolled", check },
      { type: "check_verdict", verdict: toCheckVerdict(check) },
    ],
  };
}

/** The addressed player rolls the pending check from their phone. */
export function planPlayerCheckRoll(
  state: RoomState,
  playerId: string,
  requestId: string,
  rng: () => number,
): PlanResult {
  const pending = state.pendingCheck;
  if (
    state.phase !== "ACTIVE" ||
    !pending ||
    pending.requestId !== requestId ||
    pending.playerId !== playerId ||
    pending.rolledByHost
  ) {
    return planError("No check requested");
  }
  return planCheckRoll(state, pending, rollNatural(pending, rng));
}
