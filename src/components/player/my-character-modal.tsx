"use client";

import { CharacterCard } from "@/components/player/character-card";
import { PlayerModal } from "@/components/player/player-modal";
import type { HeroSheet } from "@/session-engine/room-events";
import type { LobbyHeroSlotSnapshot, PlayerCharacterSnapshot } from "@/types/character";
import { useTranslations } from "next-intl";

type MyCharacterModalProps = {
  character: PlayerCharacterSnapshot;
  sheet?: HeroSheet | null;
  heroSlots?: LobbyHeroSlotSnapshot[];
  isOpen: boolean;
  onClose: () => void;
};

export function MyCharacterModal({
  character,
  sheet,
  heroSlots,
  isOpen,
  onClose,
}: MyCharacterModalProps) {
  const t = useTranslations("play");

  return (
    <PlayerModal title={t("myCharacterCard")} isOpen={isOpen} onClose={onClose}>
      <CharacterCard character={character} sheet={sheet} heroSlots={heroSlots} />
    </PlayerModal>
  );
}
