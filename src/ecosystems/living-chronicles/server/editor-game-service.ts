import { readGenerationSettings, readIsWithoutRoles } from "@/ecosystems/living-chronicles/lib/generation-settings";
import type { EditorGame } from "@/ecosystems/living-chronicles/types/editor-game";
import { db } from "@/lib/db";
import { toGameAddOnsDto } from "./add-ons-service";
import { getGameDice } from "./game-dice-service";
import { toEditorSceneDto } from "./game-state-mappers";
import { getGameState } from "./game-state-service";

/** The caller has checked that the host may see this game. */
export async function loadEditorGame(gameId: string): Promise<EditorGame> {
  const [game, gameState, dice] = await Promise.all([
    db.gameTemplate.findUniqueOrThrow({
      where: { id: gameId },
      include: {
        heroSlots: { orderBy: { order: "asc" } },
        traits: { orderBy: { order: "asc" } },
        scenes: {
          orderBy: { order: "asc" },
          include: {
            tasks: { orderBy: { order: "asc" } },
            illustrations: { orderBy: { order: "asc" } },
            checks: { orderBy: { order: "asc" } },
            outcomes: { orderBy: { order: "asc" } },
          },
        },
      },
    }),
    getGameState(gameId),
    getGameDice(gameId),
  ]);

  return {
    id: game.id,
    titleRu: game.titleRu,
    titleEn: game.titleEn,
    descriptionRu: game.descriptionRu,
    descriptionEn: game.descriptionEn,
    masterNotes: game.masterNotes ?? "",
    heroSlots: game.heroSlots.map((slot) => ({
      id: slot.id,
      key: slot.key,
      labelRu: slot.labelRu,
      labelEn: slot.labelEn,
      strengthTraitRu: slot.strengthTraitRu,
      strengthTraitEn: slot.strengthTraitEn,
      strengthValue: slot.strengthValue,
      weaknessTraitRu: slot.weaknessTraitRu,
      weaknessTraitEn: slot.weaknessTraitEn,
      weaknessValue: slot.weaknessValue,
    })),
    traits: game.traits.map(({ id, key, labelRu, labelEn }) => ({ id, key, labelRu, labelEn })),
    traitPointsPerStat: game.traitPointsPerStat,
    defaultStrengthValue: game.defaultStrengthValue,
    defaultWeaknessValue: game.defaultWeaknessValue,
    isWithoutRoles: readIsWithoutRoles(game.generationSettings, game.heroSlots.length, game.scenes.length),
    scenes: game.scenes.map(toEditorSceneDto),
    gameState,
    dice,
    generationSettings: readGenerationSettings(game.generationSettings),
    addOns: toGameAddOnsDto(game),
  };
}
