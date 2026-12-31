import { Prisma } from "@prisma/client";
import { checkAddOnContent } from "@/ecosystems/living-chronicles/add-ons/check";
import { readAddOns, readGameAddOns, readSceneAddOns, type UpdateAddOnsInput } from "@/ecosystems/living-chronicles/add-ons/schema";
import { gameLanguages } from "@/ecosystems/living-chronicles/add-ons/story";
import type { AddOnContent, GameAddOnsDto } from "@/ecosystems/living-chronicles/add-ons/types";
import { db } from "@/lib/db";
import { GenerationInvalidError } from "./generation-rows";
import { toEditorSceneDto } from "./game-state-mappers";
import { getGameState } from "./game-state-service";

type StoredAddOns = {
  generationSettings: Prisma.JsonValue;
  addOnData: Prisma.JsonValue;
  scenes: { sceneKey: string; addOnData: Prisma.JsonValue }[];
};

export function toGameAddOnsDto(game: StoredAddOns): GameAddOnsDto {
  return {
    addOns: readAddOns(game.generationSettings),
    content: {
      ...readGameAddOns(game.addOnData),
      scenes: game.scenes.map((scene) => ({ sceneKey: scene.sceneKey, ...readSceneAddOns(scene.addOnData) })),
    },
  };
}

const isEmptyScene = ({ echoes, twist, pair, onlyIf }: AddOnContent["scenes"][number]) =>
  echoes.length === 0 && !twist && pair.length === 0 && onlyIf.length === 0;

/** The caller has checked that the host may edit this game. Content of a switched-off add-on is kept. */
export async function saveGameAddOns(gameId: string, input: UpdateAddOnsInput): Promise<void> {
  const game = await db.gameTemplate.findUniqueOrThrow({
    where: { id: gameId },
    include: {
      heroSlots: { select: { id: true, key: true } },
      traits: { select: { key: true } },
      scenes: {
        orderBy: { order: "asc" },
        include: {
          tasks: { orderBy: { order: "asc" } },
          illustrations: true,
          checks: { orderBy: { order: "asc" } },
          outcomes: { orderBy: { order: "asc" } },
        },
      },
    },
  });
  const addOns = input.addOns ?? readAddOns(game.generationSettings);
  const { content } = input;

  if (content) {
    const { variables, endings } = await getGameState(gameId);
    const problems = checkAddOnContent(
      content,
      {
        variables,
        endings,
        scenes: game.scenes.map(toEditorSceneDto),
        heroes: game.heroSlots,
        traitKeys: game.traits.map((trait) => trait.key),
        languages: gameLanguages(game),
      },
      addOns,
    );
    if (problems.length > 0) throw new GenerationInvalidError(problems);
  }

  await db.$transaction(async (tx) => {
    const { generationSettings } = await tx.gameTemplate.findUniqueOrThrow({
      where: { id: gameId },
      select: { generationSettings: true },
    });
    const stored =
      typeof generationSettings === "object" && generationSettings !== null && !Array.isArray(generationSettings)
        ? generationSettings
        : {};
    await tx.gameTemplate.update({
      where: { id: gameId },
      data: {
        ...(input.addOns ? { generationSettings: { ...stored, addOns } } : {}),
        ...(content ? { addOnData: { goals: content.goals, items: content.items } } : {}),
      },
    });
    if (!content) return;
    for (const { id, sceneKey } of game.scenes) {
      const scene = content.scenes.find((item) => item.sceneKey === sceneKey);
      const { echoes, twist, pair, onlyIf } = scene ?? {};
      await tx.gameScene.update({
        where: { id },
        data: { addOnData: !scene || isEmptyScene(scene) ? Prisma.DbNull : { echoes, twist, pair, onlyIf } },
      });
    }
  });
}
