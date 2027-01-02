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
  RolledModifier,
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
  /** Flat help planned with the dice; absent = the flat stage 1 bonus. */
  plannedHelpBonus?: number;
  /** Rolled modifier dice, 0 when absent. */
  bonusRoll?: number;
  hindranceRoll?: number;
  standInBonus?: number;
};

export type CheckComputation = {
  traitValue: number;
  helpBonus: number;
  weaknessPenalty: number;
  standInBonus?: number;
  modifier: number;
  natural: number;
  total: number;
  success: boolean | null;
};

/**
 * SKILL: total = die + trait + help + stand-in bonus + bonus die - weakness - hindrance die, success when total >= DC;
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

  const helpBonus = input.plannedHelpBonus ?? (input.helperCount > 0 ? HELP_BONUS : 0);
  const weaknessPenalty = input.weaknessActive ? Math.abs(input.weaknessValue) : 0;
  const standInBonus = input.standInBonus ?? 0;
  const modifier =
    input.traitValue +
    helpBonus +
    standInBonus +
    (input.bonusRoll ?? 0) -
    weaknessPenalty -
    (input.hindranceRoll ?? 0);
  const total = natural + modifier;

  let success: boolean | null = null;
  if (input.dc !== null) {
    if (natural === NATURAL_SUCCESS) success = true;
    else if (natural === NATURAL_FAILURE) success = false;
    else success = total >= input.dc;
  }

  return {
    traitValue: input.traitValue,
    helpBonus,
    weaknessPenalty,
    ...(standInBonus ? { standInBonus } : {}),
    modifier,
    natural,
    total,
    success,
  };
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
  /** Rolled bonus and hindrance dice of `request.modifiers`. */
  modifierDice?: RolledDie[];
  hero: HeroTraits;
  weaknessValue: number;
  /** Scene outcomes, used for the suggestion. */
  outcomes: OutcomeDefinition[];
};

export function buildCheckRoll({
  request,
  natural,
  modifierDice = [],
  hero,
  weaknessValue,
  outcomes,
}: BuildCheckRollInput): CheckRoll {
  const mode = modeOfRequest(request);
  const plan = mode === "SKILL" ? request.modifiers : undefined;
  const rolled = (role: "bonus" | "hindrance"): RolledModifier | null => {
    const planned = plan?.[role];
    if (!planned) return null;
    const die = modifierDice.find((item) => item.role === role);
    if (!die) throw new RangeError(`The planned ${role} die was not rolled`);
    return { sides: planned.sides, value: die.value, reasons: planned.reasons };
  };
  const bonus = rolled("bonus");
  const hindrance = rolled("hindrance");
  const computed = computeCheck({
    mode,
    sides: request.sides,
    natural,
    traitValue: plan?.strengthAsDie ? 0 : resolveTraitValue(request.traitKey, hero),
    helperCount: countHelpers(request),
    weaknessActive: request.weaknessActive,
    weaknessValue,
    dc: request.dc,
    plannedHelpBonus: plan?.helpBonus,
    bonusRoll: bonus?.value,
    hindranceRoll: hindrance?.value,
    standInBonus: request.standInBonus,
  });
  const suggested = matchOutcome(outcomes, { group: request.group, success: computed.success, natural });

  return {
    requestId: request.requestId,
    sceneKey: request.sceneKey,
    group: request.group,
    playerId: request.playerId,
    traitLabel: mode === "SCALE" ? null : request.traitLabel,
    ...computed,
    ...(bonus ? { bonus } : {}),
    ...(hindrance ? { hindrance } : {}),
    sides: request.sides,
    dc: request.dc,
    suggestedOutcomeId: suggested?.id ?? null,
    ...(request.itemKey ? { itemKey: request.itemKey } : {}),
  };
}

/** Public part of a roll: dice faces and verdict only, no numbers. */
export function toCheckVerdict(roll: CheckRoll): CheckVerdict {
  return {
    requestId: roll.requestId,
    playerId: roll.playerId,
    dice: [
      ...(roll.bonus ? [{ role: "bonus" as const, sides: roll.bonus.sides, value: roll.bonus.value }] : []),
      ...(roll.hindrance
        ? [{ role: "hindrance" as const, sides: roll.hindrance.sides, value: roll.hindrance.value }]
        : []),
      { sides: roll.sides, value: roll.natural },
    ],
    success: roll.success,
  };
}

/** The main or scale die first, then the modifiers. */
export function planCheckDice(request: Pick<CheckRequest, "sides" | "modifiers">): PlannedDie[] {
  if (modeOfRequest(request) === "SCALE") return [{ role: "scale", sides: request.sides }];
  const { bonus, hindrance } = request.modifiers ?? {};
  return [
    { role: "main", sides: request.sides },
    ...(bonus ? [{ role: "bonus" as const, sides: bonus.sides }] : []),
    ...(hindrance ? [{ role: "hindrance" as const, sides: hindrance.sides }] : []),
  ];
}

const DIE_SIGN: Partial<Record<PlannedDie["role"], string>> = { bonus: "+", hindrance: "-" };

export function toPlayerCheckPrompt(request: CheckRequest): PlayerCheckPrompt {
  const { bonus, hindrance } = request.modifiers ?? {};
  // Players must not learn that the host stepped in: such a die is listed without a reason.
  const modifiers = [
    ...(bonus ? [{ role: "bonus" as const, ...bonus }] : []),
    ...(hindrance ? [{ role: "hindrance" as const, ...hindrance }] : []),
  ].flatMap(({ role, sides, reasons }) => {
    const shown = reasons.filter((reason) => reason !== "host");
    return shown.length > 0 ? [{ role, sides, reasons: shown }] : [];
  });
  return {
    requestId: request.requestId,
    playerId: request.playerId,
    traitLabel: request.traitLabel,
    ...(request.approach ? { approach: request.approach } : {}),
    dice: planCheckDice(request).map((die) => `${DIE_SIGN[die.role] ?? ""}d${die.sides}`),
    ...(modifiers.length > 0 ? { modifiers } : {}),
  };
}

/** `rng` returns a float in [0, 1), like Math.random; injected so callers and tests control it. */
export function rollPlannedDice(plan: PlannedDie[], rng: () => number): RolledDie[] {
  return plan.map((die) => ({ ...die, value: Math.floor(rng() * die.sides) + 1 }));
}
