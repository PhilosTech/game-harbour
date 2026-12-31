import { DEFAULT_LEVEL, HELP_BONUS, HELP_ON_TOP_BONUS, STRENGTH_TRAIT_PREFIX } from "./constants";
import type {
  BonusDie,
  DiceConfig,
  DiceOverride,
  DiceReason,
  DifficultyLevel,
  HeroRelation,
  HeroSlotRef,
  HindranceDie,
  ModifierPlan,
} from "./types";

const ALL_DICE: DiceConfig = { help: true, hindrance: true, strongBonus: true, hiddenEvent: true };

/**
 * Dice roles the game uses. null = a game without a level or config, which keeps
 * the flat stage 1 bonuses. Extended-only dice are always off on the standard level.
 */
export function resolveDiceConfig(stored: DiceConfig | null, level: DifficultyLevel | null): DiceConfig | null {
  if (stored === null && level === null) return null;
  const config = stored ?? ALL_DICE;
  const isExtended = (level ?? DEFAULT_LEVEL) === "EXTENDED";
  return {
    help: config.help,
    hindrance: config.hindrance,
    strongBonus: isExtended && config.strongBonus,
    hiddenEvent: isExtended && config.hiddenEvent,
  };
}

/** Relations exist only on the extended level; the pair is unordered. */
export function relationBetween(
  relations: HeroRelation[],
  level: DifficultyLevel | null,
  slotA: string | null,
  slotB: string | null,
): HeroRelation | null {
  if (level !== "EXTENDED" || slotA === null || slotB === null) return null;
  return (
    relations.find(
      ({ slotAId, slotBId }) => (slotAId === slotA && slotBId === slotB) || (slotAId === slotB && slotBId === slotA),
    ) ?? null
  );
}

export type ModifierPlanInput = {
  config: DiceConfig | null;
  level: DifficultyLevel | null;
  check: { traitKey: string | null; requiredTag?: string | null; favoredSlotId?: string | null };
  /** null when the roller has no role. */
  roller: HeroSlotRef | null;
  /** Slot of every helper other than the roller; null for a helper without a role. */
  helperSlotIds: (string | null)[];
  relations: HeroRelation[];
  isHazardous: boolean;
  override?: DiceOverride;
};

/** SKILL checks only: at most one bonus die and one hindrance die. null = flat stage 1 bonuses. */
export function planModifiers(input: ModifierPlanInput): ModifierPlan | null {
  const { config, level, check, roller, relations, override } = input;
  if (!config) return null;

  const helperRelations = input.helperSlotIds.map((slotId) => relationBetween(relations, level, roller?.id ?? null, slotId));
  const hasHelp = helperRelations.some((relation) => relation?.kind !== "CONFLICT");
  const hasBond = helperRelations.some((relation) => relation?.kind === "BOND");
  const isStrength = roller !== null && check.traitKey === `${STRENGTH_TRAIT_PREFIX}${roller.key}`;
  const isFavored = roller !== null && check.favoredSlotId === roller.id && !isStrength;
  const strengthAsDie = isStrength && config.strongBonus;

  let bonus: BonusDie | null = null;
  if (strengthAsDie) bonus = { sides: 8, reasons: ["strength"] };
  else if (hasBond && config.strongBonus) bonus = { sides: 8, reasons: ["bond"] };
  else if (isFavored && config.help) bonus = { sides: 4, reasons: ["favored"] };
  else if (hasHelp && config.help) bonus = { sides: 4, reasons: ["help"] };

  const isHelpDie = bonus?.reasons.some((reason) => reason === "help" || reason === "bond") ?? false;
  let helpBonus = 0;
  if (hasHelp && !isHelpDie) helpBonus = bonus ? HELP_ON_TOP_BONUS : HELP_BONUS;

  const hindranceReasons: DiceReason[] = [];
  if (check.requiredTag && !roller?.tags?.includes(check.requiredTag)) hindranceReasons.push("missing_tag");
  if (input.isHazardous) hindranceReasons.push("hazard");
  let hindrance: HindranceDie | null =
    config.hindrance && hindranceReasons.length > 0 ? { sides: 6, reasons: hindranceReasons } : null;

  const wanted = override?.bonus;
  if (wanted === null) {
    bonus = null;
    helpBonus = 0;
  } else if (wanted !== undefined && wanted !== bonus?.sides) {
    const isAllowed = wanted === 8 ? config.strongBonus : config.help;
    if (isAllowed) {
      if (!bonus) helpBonus = 0;
      bonus = { sides: wanted, reasons: ["host"] };
    }
  }
  if (override?.hindrance === false) hindrance = null;
  else if (override?.hindrance && !hindrance && config.hindrance) hindrance = { sides: 6, reasons: ["host"] };

  return { bonus, hindrance, helpBonus, strengthAsDie };
}
