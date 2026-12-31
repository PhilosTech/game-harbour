"use client";

import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { RoomState } from "@/session-engine/room-events";
import { useMainTextSlot } from "./use-main-text-slot";

/** Game-state content for the player's phone, read from the already sanitized room state. */
export function usePlayerStageContent(
  roomState: RoomState | null,
  playerId: string,
  locale: string,
) {
  const mainText = useMainTextSlot(
    roomState?.activeScene ?? null,
    roomState?.narrations ?? [],
    locale,
  );
  const ownPrompt =
    [roomState?.checkPrompt, roomState?.pairedPrompt].find(
      (prompt) => prompt?.playerId === playerId,
    ) ?? null;
  const rollerNameOf = (rollerId: string) => {
    const roller = roomState?.players.find((player) => player.id === rollerId);
    const hero = roller?.character?.heroSlotId
      ? pickLocalizedGameText(
          locale,
          roller.character.heroLabelRu,
          roller.character.heroLabelEn,
        )
      : "";
    return hero || roller?.displayName || "";
  };

  return {
    mainText,
    variableDefinitions: roomState?.game.variables ?? [],
    variableValues: roomState?.variables ?? {},
    ownPrompt,
    verdict: roomState?.lastVerdict ?? null,
    rollerNameOf,
  };
}
