import {
  STRENGTH_TRAIT_PREFIX,
  type Condition,
  type Effect,
  type VariableValue,
} from "@/ecosystems/living-chronicles/game-state";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { LobbySetupSnapshot, PlayerSnapshot } from "@/session-engine/room-events";
import type {
  RoomEndingDefinition,
  RoomGameData,
  RoomVariableDefinition,
} from "@/session-engine/room-game";

export type FlagLabels = { on: string; off: string };

export function formatSigned(value: number): string {
  return value >= 0 ? `+${value}` : String(value);
}

/** General trait label by key, or the role's strength label for "strength:<slotKey>". */
export function traitLabelFor(
  traitKey: string | null,
  game: RoomGameData,
  lobby: LobbySetupSnapshot,
  locale: string,
): string | null {
  if (!traitKey) return null;
  if (traitKey.startsWith(STRENGTH_TRAIT_PREFIX)) {
    const slotKey = traitKey.slice(STRENGTH_TRAIT_PREFIX.length);
    const slotId = game.heroSlots.find((slot) => slot.key === slotKey)?.id;
    const slot = lobby.heroSlots.find((item) => item.id === slotId);
    return slot ? pickLocalizedGameText(locale, slot.strengthTraitRu, slot.strengthTraitEn) : slotKey;
  }
  const trait = game.traits.find((item) => item.key === traitKey);
  return trait ? pickLocalizedGameText(locale, trait.labelRu, trait.labelEn) : traitKey;
}

export function heroSlotLabel(
  heroSlotId: string | null,
  lobby: LobbySetupSnapshot,
  locale: string,
): string | null {
  const slot = lobby.heroSlots.find((item) => item.id === heroSlotId);
  return slot ? pickLocalizedGameText(locale, slot.labelRu, slot.labelEn) : null;
}

/** "Anna (Engineer)" when the player has a hero, otherwise just the name. */
export function playerLabel(player: PlayerSnapshot | undefined, locale: string): string {
  if (!player) return "?";
  const hero = player.character
    ? pickLocalizedGameText(locale, player.character.heroLabelRu, player.character.heroLabelEn)
    : "";
  return hero ? `${player.displayName} (${hero})` : player.displayName;
}

export function variableLabel(definition: RoomVariableDefinition | undefined, key: string, locale: string): string {
  return definition ? pickLocalizedGameText(locale, definition.labelRu, definition.labelEn) || key : key;
}

export function formatVariableValue(
  definition: RoomVariableDefinition | undefined,
  value: VariableValue | undefined,
  locale: string,
  flags: FlagLabels,
): string {
  if (value === undefined) return "-";
  if (typeof value === "boolean") return value ? flags.on : flags.off;
  if (typeof value === "string") {
    const option = definition?.options?.find((item) => item.key === value);
    return option ? pickLocalizedGameText(locale, option.labelRu, option.labelEn) || value : value;
  }
  return String(value);
}

function findDefinition(game: RoomGameData, key: string) {
  return game.variables.find((item) => item.key === key);
}

/** "Heat -1", "Fuel = relay". */
export function formatEffect(effect: Effect, game: RoomGameData, locale: string, flags: FlagLabels): string {
  const definition = findDefinition(game, effect.variableKey);
  const label = variableLabel(definition, effect.variableKey, locale);
  if (effect.op === "add") {
    return `${label} ${formatSigned(effect.value)}`;
  }
  return `${label} = ${formatVariableValue(definition, effect.value, locale, flags)}`;
}

/** What is still missing for an ending: "Evidence +1" for counters, "Fuel = relay" otherwise. */
export function formatMissing(
  condition: Condition,
  delta: number | null,
  game: RoomGameData,
  locale: string,
  flags: FlagLabels,
): string {
  const definition = findDefinition(game, condition.variableKey);
  const label = variableLabel(definition, condition.variableKey, locale);
  if (delta !== null) return `${label} ${formatSigned(delta)}`;
  const value = formatVariableValue(definition, condition.value, locale, flags);
  return condition.op === "neq" ? `${label} ≠ ${value}` : `${label} = ${value}`;
}

export function endingTitle(ending: RoomEndingDefinition, locale: string): string {
  return pickLocalizedGameText(locale, ending.titleRu, ending.titleEn) || ending.key;
}
