import {
  HELP_BONUS,
  NATURAL_FAILURE,
  NATURAL_SUCCESS,
  relationBetween,
  resolveStandInBonus,
  resolveTraitValue,
  SKILL_DIE_SIDES,
  STRENGTH_TRAIT_PREFIX,
  type CheckDefinition,
  type ModifierPlan,
  type RelationKind,
} from "@/ecosystems/living-chronicles/game-state";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { PlayerSnapshot, RoomState } from "@/session-engine/room-events";
import { buildHeroTraits, claimedHeroSlotIds, planDraftModifiers } from "@/session-engine/room-checks";
import type { CheckRequestDraft } from "@/session-engine/room-host-action-schema";
import { findSceneGameData, type RoomGameData } from "@/session-engine/room-game";

export function hasSkill(player: PlayerSnapshot, game: RoomGameData, tag: string): boolean {
  const slot = game.heroSlots.find((item) => item.id === player.character?.heroSlotId);
  return slot?.tags?.includes(tag) ?? false;
}

/** Best suited first: the required skill, then the trait of the check, then the join order. */
export function sortRollers(
  players: PlayerSnapshot[],
  game: RoomGameData,
  requiredTag: string | null,
  traitKey: string | null = null,
): PlayerSnapshot[] {
  const skill = (player: PlayerSnapshot) => (requiredTag ? Number(hasSkill(player, game, requiredTag)) : 0);
  const trait = (player: PlayerSnapshot) => resolveTraitValue(traitKey, buildHeroTraits(player, game));
  return [...players].sort((a, b) => skill(b) - skill(a) || trait(b) - trait(a));
}

/** Share of d20 rolls that succeed with these modifiers, 0-100. */
export function successChance(
  dc: number,
  modifier: number,
  plan: Pick<ModifierPlan, "bonus" | "hindrance"> | null,
): number {
  const faces = (sides: number | undefined) => (sides ? Array.from({ length: sides }, (_, index) => index + 1) : [0]);
  const bonuses = faces(plan?.bonus?.sides);
  const hindrances = faces(plan?.hindrance?.sides);
  let wins = 0;
  for (const natural of faces(SKILL_DIE_SIDES)) {
    for (const bonus of bonuses) {
      for (const hindrance of hindrances) {
        const isHit = natural + bonus - hindrance + modifier >= dc;
        if (natural === NATURAL_SUCCESS || (natural !== NATURAL_FAILURE && isHit)) wins += 1;
      }
    }
  }
  return Math.round((wins / (SKILL_DIE_SIDES * bonuses.length * hindrances.length)) * 100);
}

/** The player a check belongs to: its own hero, or the hero whose strength it is. */
export function boundRollerId(check: CheckDefinition | undefined, room: RoomState): string | null {
  const strengthOf = check?.traitKey?.startsWith(STRENGTH_TRAIT_PREFIX)
    ? check.traitKey.slice(STRENGTH_TRAIT_PREFIX.length)
    : null;
  const bound = check?.heroSlotId
    ? room.players.find((player) => player.character?.heroSlotId === check.heroSlotId)
    : room.players.find((player) => strengthOf !== null && buildHeroTraits(player, room.game).slotKey === strengthOf);
  return bound?.id ?? null;
}

export type RollPreview = {
  traitValue: number;
  helpBonus: number;
  weaknessPenalty: number;
  standInBonus: number;
  modifier: number;
  /** null = flat stage 1 bonuses. */
  plan: ModifierPlan | null;
};

/** What the server will add to this roll; null for a scale roll, which has no bonuses. */
export function previewRoll(room: RoomState, draft: CheckRequestDraft): RollPreview | null {
  const player = room.players.find((item) => item.id === draft.playerId);
  if (!player || draft.sides !== SKILL_DIE_SIDES) return null;
  const plan = planDraftModifiers(draft, room);
  const check = findSceneGameData(room.game, draft.sceneKey)?.checks.find((item) => item.id === draft.checkId);
  const traitValue = plan?.strengthAsDie ? 0 : resolveTraitValue(draft.traitKey, buildHeroTraits(player, room.game));
  const helpBonus = plan ? plan.helpBonus : draft.helperPlayerIds.length > 0 ? HELP_BONUS : 0;
  const weaknessPenalty = draft.weaknessActive ? (player.character?.weaknessValue ?? 0) : 0;
  const standInBonus = resolveStandInBonus(check, claimedHeroSlotIds(room));
  const modifier = traitValue + helpBonus + standInBonus - weaknessPenalty;
  return { traitValue, helpBonus, weaknessPenalty, standInBonus, modifier, plan };
}

export function relationKindBetween(room: RoomState, rollerId: string | null, helperId: string): RelationKind | null {
  const slotOf = (id: string | null) => room.players.find((player) => player.id === id)?.character?.heroSlotId ?? null;
  const { relations = [], level } = room.game;
  return relationBetween(relations, level, slotOf(rollerId), slotOf(helperId))?.kind ?? null;
}

export function skillLabel(game: RoomGameData, tag: string, locale: string): string {
  const skill = game.skillTags?.find((item) => item.key === tag);
  return skill ? pickLocalizedGameText(locale, skill.labelRu, skill.labelEn) || tag : tag;
}
