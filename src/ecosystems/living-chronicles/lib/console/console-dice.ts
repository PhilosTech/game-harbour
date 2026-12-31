import { relationBetween, type RelationKind } from "@/ecosystems/living-chronicles/game-state";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { PlayerSnapshot, RoomState } from "@/session-engine/room-events";
import type { RoomGameData } from "@/session-engine/room-game";

export function hasSkill(player: PlayerSnapshot, game: RoomGameData, tag: string): boolean {
  const slot = game.heroSlots.find((item) => item.id === player.character?.heroSlotId);
  return slot?.tags?.includes(tag) ?? false;
}

/** Heroes with the required skill first, otherwise the join order. */
export function sortRollers(players: PlayerSnapshot[], game: RoomGameData, requiredTag: string | null): PlayerSnapshot[] {
  if (!requiredTag) return players;
  return [...players].sort((a, b) => Number(hasSkill(b, game, requiredTag)) - Number(hasSkill(a, game, requiredTag)));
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
