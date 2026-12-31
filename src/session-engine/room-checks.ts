import {
  buildCheckRoll,
  DEFAULT_LEVEL,
  planCheckDice,
  planModifiers,
  relationBetween,
  resolveDiceConfig,
  resolveStandInBonus,
  rollPlannedDice,
  SCALE_DIE_SIDES_BY_LEVEL,
  SKILL_DIE_SIDES,
  STRENGTH_TRAIT_PREFIX,
  toCheckVerdict,
  type CheckRequest,
  type HeroTraits,
  type ModifierPlan,
  type RolledDie,
} from "@/ecosystems/living-chronicles/game-state";
import { canUseItem } from "./room-add-ons";
import type { CheckRequestDraft } from "./room-host-action-schema";
import type { PlayerSnapshot, RoomEventPayload, RoomState } from "./room-events";
import { findSceneGameData, type RoomGameData } from "./room-game";
import { buildOutcomeEvents, isGroupSettled } from "./room-outcomes";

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

function slotIdOf(state: RoomState, playerId: string): string | null {
  return state.players.find((player) => player.id === playerId)?.character?.heroSlotId ?? null;
}

/** Heroes in conflict cannot help each other. */
export function canHelp(state: RoomState, rollerId: string, helperId: string): boolean {
  const { relations = [], level } = state.game;
  return relationBetween(relations, level, slotIdOf(state, rollerId), slotIdOf(state, helperId))?.kind !== "CONFLICT";
}

/** Modifier dice for a skill check; the console preview and the server use the same plan. */
export function planDraftModifiers(
  draft: Pick<CheckRequestDraft, "sceneKey" | "checkId" | "playerId" | "helperPlayerIds" | "traitKey" | "diceOverride">,
  state: RoomState,
): ModifierPlan | null {
  const { game } = state;
  const scene = findSceneGameData(game, draft.sceneKey);
  const check = scene?.checks.find((item) => item.id === draft.checkId);
  const rollerSlotId = slotIdOf(state, draft.playerId);
  return planModifiers({
    config: resolveDiceConfig(game.diceConfig ?? null, game.level),
    level: game.level,
    check: { traitKey: draft.traitKey, requiredTag: check?.requiredTag, favoredSlotId: check?.favoredSlotId },
    roller: game.heroSlots.find((slot) => slot.id === rollerSlotId) ?? null,
    helperSlotIds: [...new Set(draft.helperPlayerIds)]
      .filter((helperId) => helperId !== draft.playerId)
      .map((helperId) => slotIdOf(state, helperId)),
    relations: game.relations ?? [],
    isHazardous: scene?.isHazardous ?? false,
    override: draft.diceOverride,
  });
}

/** Hero slots taken in this session. */
export function claimedHeroSlotIds(state: Pick<RoomState, "players">): string[] {
  return state.players.flatMap((player) => player.character?.heroSlotId ?? []);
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
  let approach: CheckRequest["approach"];
  let standInBonus = 0;
  if (draft.checkId !== null) {
    const check = findSceneGameData(state.game, draft.sceneKey)?.checks.find(
      (item) => item.id === draft.checkId,
    );
    if (!check) return { ok: false, error: "Check not found" };
    if (check.die !== draft.sides) return { ok: false, error: "Invalid die" };
    group = check.group;
    standInBonus = resolveStandInBonus(check, claimedHeroSlotIds(state));
    const { labelRu = "", labelEn = "" } = check;
    if (labelRu || labelEn) approach = { labelRu, labelEn };
  }

  const isSkill = draft.sides === SKILL_DIE_SIDES;
  if (!isSkill && draft.sides !== scaleSides(state.game)) {
    return { ok: false, error: "Invalid die" };
  }
  if (isSkill && draft.traitKey !== null && !isKnownTraitKey(draft.traitKey, state.game)) {
    return { ok: false, error: "Unknown trait" };
  }

  if (draft.itemKey && (!isSkill || !canUseItem(state, draft.itemKey))) {
    return { ok: false, error: "Item is not available" };
  }

  const helpers = isSkill
    ? [...new Set(draft.helperPlayerIds)].filter((helperId) => helperId !== draft.playerId)
    : [];
  const helperPlayerIds = helpers.filter((helperId) => canHelp(state, draft.playerId, helperId));
  // In a group roll everyone takes part, so a hero in conflict just gives no help.
  if (!draft.isGroupRoll && helperPlayerIds.length < helpers.length) {
    return { ok: false, error: "Heroes in conflict cannot help each other" };
  }
  const modifiers = isSkill ? planDraftModifiers({ ...draft, helperPlayerIds }, state) : null;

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
      ...(standInBonus ? { standInBonus } : {}),
      ...(approach ? { approach } : {}),
      ...(modifiers ? { modifiers } : {}),
      ...(draft.itemKey ? { itemKey: draft.itemKey } : {}),
    },
  };
}

/** `rng` returns a float in [0, 1), like Math.random. */
export function rollCheckDice(request: CheckRequest, rng: () => number): RolledDie[] {
  return rollPlannedDice(planCheckDice(request), rng);
}

/** Server-side roll: `check_rolled` (host-only numbers), public `check_verdict`, then the matching outcome if it is still open. */
export function planCheckRoll(
  state: RoomState,
  request: CheckRequest,
  dice: RolledDie[],
): PlanResult {
  const player = state.players.find((entry) => entry.id === request.playerId);
  if (!player) return planError("Player not found");

  const [main, ...modifierDice] = dice;
  const outcomes = findSceneGameData(state.game, request.sceneKey)?.outcomes ?? [];
  const check = buildCheckRoll({
    request,
    natural: main.value,
    modifierDice,
    hero: buildHeroTraits(player, state.game),
    weaknessValue: player.character?.weaknessValue ?? 0,
    outcomes,
  });
  const matched = outcomes.find((outcome) => outcome.id === check.suggestedOutcomeId);
  const isOpen = matched && !isGroupSettled(state, request.sceneKey, matched.group);

  return {
    ok: true,
    events: [
      { type: "check_rolled", check },
      { type: "check_verdict", verdict: toCheckVerdict(check) },
      ...(isOpen ? buildOutcomeEvents(state, request.sceneKey, matched) : []),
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
  const pending = [state.pendingCheck, state.pairedCheck].find((request) => request?.requestId === requestId);
  if (state.phase !== "ACTIVE" || !pending || pending.playerId !== playerId || pending.rolledByHost) {
    return planError("No check requested");
  }
  return planCheckRoll(state, pending, rollCheckDice(pending, rng));
}
