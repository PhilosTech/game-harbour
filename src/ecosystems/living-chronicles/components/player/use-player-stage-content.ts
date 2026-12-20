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
  const prompt = roomState?.checkPrompt ?? null;
  const ownPrompt = prompt?.playerId === playerId ? prompt : null;
  const verdict = roomState?.lastVerdict ?? null;
  const roller = verdict
    ? roomState?.players.find((player) => player.id === verdict.playerId)
    : undefined;
  const rollerHero = roller?.character?.heroSlotId
    ? pickLocalizedGameText(
        locale,
        roller.character.heroLabelRu,
        roller.character.heroLabelEn,
      )
    : "";

  return {
    mainText,
    variableDefinitions: roomState?.game.variables ?? [],
    variableValues: roomState?.variables ?? {},
    ownPrompt,
    verdict,
    rollerName: rollerHero || roller?.displayName || "",
  };
}
