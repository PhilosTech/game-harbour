import { HELP_BONUS, NATURAL_FAILURE, NATURAL_SUCCESS, SKILL_DIE_SIDES, STRENGTH_TRAIT_PREFIX } from "./constants";
import { matchOutcome } from "./outcomes";
import type {
  CheckRequest,
  CheckRoll,
  CheckVerdict,
  OutcomeDefinition,
  PlannedDie,
  PlayerCheckPrompt,
  RollMode,
  RolledDie,
} from "./types";

export type ComputeCheckInput = {
  mode: RollMode;
  sides: number;
  natural: number;
  /** Ignored for SCALE. */
  traitValue: number;
  /** Distinct helpers other than the roller; ignored for SCALE. */
  helperCount: number;
  weaknessActive: boolean;
  /** Stored positive (3 means -3). */
  weaknessValue: number;
  /** SKILL only; a free roll without DC gets no verdict. */
  dc: number | null;
};

export type CheckComputation = {
  traitValue: number;
  helpBonus: number;
  weaknessPenalty: number;
  modifier: number;
  natural: number;
  total: number;
  success: boolean | null;
};

/**
 * SKILL: total = die + trait + help - weakness, success when total >= DC;
 * natural 20 always succeeds, natural 1 always fails.
 * SCALE: the bare die, no bonuses, no verdict (the outcome is picked by range).
 */
export function computeCheck(input: ComputeCheckInput): CheckComputation {
  const { mode, sides, natural } = input;
  if (!Number.isInteger(natural) || natural < 1 || natural > sides) {
    throw new RangeError(`Natural roll ${natural} is outside 1..${sides}`);
  }

  if (mode === "SCALE") {
    return { traitValue: 0, helpBonus: 0, weaknessPenalty: 0, modifier: 0, natural, total: natural, success: null };
  }

  const helpBonus = input.helperCount > 0 ? HELP_BONUS : 0;
  const weaknessPenalty = input.weaknessActive ? Math.abs(input.weaknessValue) : 0;
  const modifier = input.traitValue + helpBonus - weaknessPenalty;
  const total = natural + modifier;

  let success: boolean | null = null;
  if (input.dc !== null) {
    if (natural === NATURAL_SUCCESS) success = true;
    else if (natural === NATURAL_FAILURE) success = false;
    else success = total >= input.dc;
  }

  return { traitValue: input.traitValue, helpBonus, weaknessPenalty, modifier, natural, total, success };
}

export type HeroTraits = {
  /** GameHeroSlot.key of the hero's role; null when the player has no role. */
  slotKey: string | null;
  strengthValue: number;
  /** Rolled general traits, 0..3. */
  traits: Record<string, number>;
};

/** "strength:<slotKey>" gives the strength bonus only to that role; a missing trait gives 0. */
export function resolveTraitValue(traitKey: string | null, hero: HeroTraits): number {
  if (!traitKey) return 0;
  if (traitKey.startsWith(STRENGTH_TRAIT_PREFIX)) {
    const slotKey = traitKey.slice(STRENGTH_TRAIT_PREFIX.length);
    return hero.slotKey === slotKey ? hero.strengthValue : 0;
  }
  return hero.traits[traitKey] ?? 0;
}

/** Group roll: the leader rolls with their own trait, everyone else counts as a helper. */
export function buildGroupRollParticipants(
  leaderId: string,
  participantIds: string[],
): { playerId: string; helperPlayerIds: string[] } {
  const helperPlayerIds = [...new Set(participantIds)].filter((id) => id !== leaderId);
  return { playerId: leaderId, helperPlayerIds };
}

export function countHelpers(request: Pick<CheckRequest, "playerId" | "helperPlayerIds">): number {
  return new Set(request.helperPlayerIds.filter((id) => id !== request.playerId)).size;
}

/** SKILL is always d20 and SCALE never is, so the die alone tells the mode. */
export function modeOfRequest(request: Pick<CheckRequest, "sides">): RollMode {
  return request.sides === SKILL_DIE_SIDES ? "SKILL" : "SCALE";
}

export type BuildCheckRollInput = {
  request: CheckRequest;
  natural: number;
  hero: HeroTraits;
  weaknessValue: number;
  /** Scene outcomes, used for the suggestion. */
  outcomes: OutcomeDefinition[];
};

export function buildCheckRoll({ request, natural, hero, weaknessValue, outcomes }: BuildCheckRollInput): CheckRoll {
  const mode = modeOfRequest(request);
  const computed = computeCheck({
    mode,
    sides: request.sides,
    natural,
    traitValue: resolveTraitValue(request.traitKey, hero),
    helperCount: countHelpers(request),
    weaknessActive: request.weaknessActive,
    weaknessValue,
    dc: request.dc,
  });
  const suggested = matchOutcome(outcomes, { group: request.group, success: computed.success, natural });

  return {
    requestId: request.requestId,
    sceneKey: request.sceneKey,
    group: request.group,
    playerId: request.playerId,
    traitLabel: mode === "SCALE" ? null : request.traitLabel,
    ...computed,
    sides: request.sides,
    dc: request.dc,
    suggestedOutcomeId: suggested?.id ?? null,
  };
}

/** Public part of a roll: dice faces and verdict only, no numbers. */
export function toCheckVerdict(roll: CheckRoll): CheckVerdict {
  return {
    requestId: roll.requestId,
    playerId: roll.playerId,
    dice: [{ sides: roll.sides, value: roll.natural }],
    success: roll.success,
  };
}

export function planCheckDice(request: Pick<CheckRequest, "sides">): PlannedDie[] {
  return [{ role: modeOfRequest(request) === "SCALE" ? "scale" : "main", sides: request.sides }];
}

export function toPlayerCheckPrompt(request: CheckRequest): PlayerCheckPrompt {
  return {
    requestId: request.requestId,
    playerId: request.playerId,
    traitLabel: request.traitLabel,
    dice: planCheckDice(request).map((die) => `d${die.sides}`),
  };
}

/** `rng` returns a float in [0, 1), like Math.random; injected so callers and tests control it. */
export function rollPlannedDice(plan: PlannedDie[], rng: () => number): RolledDie[] {
  return plan.map((die) => ({ ...die, value: Math.floor(rng() * die.sides) + 1 }));
}
