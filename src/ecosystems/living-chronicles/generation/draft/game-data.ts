import type { AddOn } from "@/ecosystems/living-chronicles/add-ons/types";
import type { HeroSlotSetup } from "@/types/hero-slot-setup";
import type { GenerationGameData } from "../types";

export type GameDataSource = {
  titleRu: string;
  titleEn: string;
  descriptionRu: string;
  descriptionEn: string;
  masterNotes: string | null;
  heroSlots: HeroSlotSetup[];
  traits: { key?: string; labelRu: string; labelEn: string }[];
  skills: { key: string; labelRu: string; labelEn: string }[];
  addOns?: AddOn[];
};

/** Used by both the form and the save service; only saved (keyed) heroes and traits count. */
export function toGenerationGameData(game: GameDataSource): GenerationGameData {
  return {
    titleRu: game.titleRu,
    titleEn: game.titleEn,
    descriptionRu: game.descriptionRu,
    descriptionEn: game.descriptionEn,
    masterNotes: game.masterNotes ?? "",
    heroes: game.heroSlots.flatMap((slot) =>
      slot.key
        ? [
            {
              key: slot.key,
              labelRu: slot.labelRu,
              labelEn: slot.labelEn,
              strengthRu: slot.strengthTraitRu,
              strengthEn: slot.strengthTraitEn,
              weaknessRu: slot.weaknessTraitRu,
              weaknessEn: slot.weaknessTraitEn,
            },
          ]
        : [],
    ),
    traits: game.traits.flatMap(({ key, labelRu, labelEn }) => (key ? [{ key, labelRu, labelEn }] : [])),
    skills: game.skills.map(({ key, labelRu, labelEn }) => ({ key, labelRu, labelEn })),
    ...(game.addOns?.length ? { addOns: game.addOns } : {}),
  };
}
