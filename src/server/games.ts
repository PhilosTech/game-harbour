import { GameStatus, GameVisibility, Prisma, SceneType } from "@prisma/client";
import { z } from "zod";
import {
  bilingualGameContentSchema,
  bilingualSceneBodySchema,
  updateGameSchema,
} from "@/lib/game-content-i18n";
import { db } from "@/lib/db";
import { sceneKeySchema } from "@/lib/scene-key";
import { createUniqueGameSlug } from "@/lib/slug";
import { copyGameImages, deleteReleasedImages, listSceneImageUrls } from "@/server/game-images";
import { assignStableKeys } from "@/lib/setup-key";
import { importedSceneSchema } from "@/lib/ai-scene-import";
import type { saveGenerationSchema } from "@/ecosystems/living-chronicles/server/generation-rows";
import { saveGeneration } from "@/ecosystems/living-chronicles/server/generation-save-service";
import { MAX_CHECKS_PER_SCENE, MAX_OUTCOMES_PER_SCENE } from "@/ecosystems/living-chronicles/generation/prompt/limits";
import { updateAddOnsSchema } from "@/ecosystems/living-chronicles/add-ons/schema";
import { saveGameAddOns } from "@/ecosystems/living-chronicles/server/add-ons-service";
import { saveGameDice } from "@/ecosystems/living-chronicles/server/game-dice-service";
import { sceneDiceData } from "@/ecosystems/living-chronicles/server/game-dice-writers";
import {
  gameDiceInputSchema,
  gameStateInputSchema,
  hiddenTableSchema,
  sceneCheckInputSchema,
  stateKeySchema,
  sceneOutcomeInputSchema,
} from "@/ecosystems/living-chronicles/server/game-state-schemas";
import {
  saveGameState,
  saveGenerationSettings,
  syncSceneChecksAndOutcomes,
  validateStateWith,
} from "@/ecosystems/living-chronicles/server/game-state-service";
import {
  toCheckDto,
  toEditorSceneDto,
  toOutcomeDto,
} from "@/ecosystems/living-chronicles/server/game-state-mappers";
import type { ValidationIssueDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { generationSettingsSchema } from "@/ecosystems/living-chronicles/lib/generation-settings";
import { coverSceneSelect } from "@/ecosystems/living-chronicles/lib/game-cover";
import { syncById } from "@/ecosystems/living-chronicles/server/sync-by-id";
import { checkGame, playBlockers } from "@/ecosystems/living-chronicles/game-check/check-game";
import { MIN_HEROES, MIN_TRAITS } from "@/ecosystems/living-chronicles/game-check/limits";
import type { SectionId } from "@/ecosystems/living-chronicles/game-check/sections";
import { loadEditorGame } from "@/ecosystems/living-chronicles/server/editor-game-service";
import { releaseRemovedHeroes } from "@/ecosystems/living-chronicles/server/removed-heroes";
import type { EditorGame } from "@/ecosystems/living-chronicles/types/editor-game";
import {
  asNullableJson,
  copyDiceRows,
  copyGameStateRows,
  copySceneStateRows,
} from "@/ecosystems/living-chronicles/server/game-state-copy";

export class GameError extends Error {
  constructor(
    message: string,
    public code:
      | "NOT_FOUND"
      | "FORBIDDEN"
      | "NO_SCENES"
      | "NOT_EDITABLE"
      | "SCENE_KEY_TAKEN"
      | "ARCHIVED"
      | "NOT_ARCHIVED"
      | "PUBLIC_GAME"
      | "HAS_ACTIVE_SESSION"
      | "GAME_HAS_ERRORS",
  ) {
    super(message);
    this.name = "GameError";
  }
}

/** The game has errors that the host must fix in the editor before playing. */
export class GameBrokenError extends GameError {
  constructor(public sections: SectionId[]) {
    super("The game has errors", "GAME_HAS_ERRORS");
  }
}

export const createGameSchema = bilingualGameContentSchema.extend({
  visibility: z.nativeEnum(GameVisibility).default(GameVisibility.PRIVATE),
});

export { sceneKeySchema } from "@/lib/scene-key";

export const createSceneSchema = z
  .object({
    sceneKey: sceneKeySchema,
    type: z.nativeEnum(SceneType).default(SceneType.STORY),
    hostOnlyNotes: z.string().trim().optional(),
  })
  .merge(bilingualSceneBodySchema);

const sceneTaskInputSchema = z.object({
  key: stateKeySchema.nullable().optional().default(null),
  textRu: z.string().trim().max(2000),
  textEn: z.string().trim().max(2000),
  heroSlotId: z.string().max(64).nullable().optional().default(null),
});

const sceneIllustrationInputSchema = z.object({
  imageUrl: z.string().trim().max(2000),
  labelRu: z.string().trim().max(200).optional().default(""),
  labelEn: z.string().trim().max(200).optional().default(""),
});

export const updateSceneSchema = z
  .object({
    type: z.nativeEnum(SceneType),
    hostOnlyNotes: z.string().trim(),
    imageUrl: z.string().trim().max(2000).optional().default(""),
    tasks: z.array(sceneTaskInputSchema).max(20).default([]),
    illustrations: z.array(sceneIllustrationInputSchema).max(20).default([]),
    // Omitted = left as stored.
    checks: z.array(sceneCheckInputSchema).max(MAX_CHECKS_PER_SCENE).optional(),
    outcomes: z.array(sceneOutcomeInputSchema).max(MAX_OUTCOMES_PER_SCENE).optional(),
    isHazardous: z.boolean().optional(),
    hasPersonalEndings: z.boolean().optional(),
    hiddenTable: hiddenTableSchema.nullable().optional(),
  })
  .merge(bilingualSceneBodySchema);

export async function getHostOwnGames(hostId: string) {
  return db.gameTemplate.findMany({
    where: { hostId, archivedAt: null },
    orderBy: { updatedAt: "desc" },
    include: {
      heroSlots: { orderBy: { order: "asc" }, select: { id: true, labelRu: true, labelEn: true } },
      scenes: coverSceneSelect,
      _count: { select: { scenes: true, endings: true, liveSessions: true } },
    },
  });
}

export async function getCommunityGames(excludeHostId: string) {
  return db.gameTemplate.findMany({
    where: {
      hostId: { not: null, notIn: [excludeHostId] },
      visibility: GameVisibility.PUBLIC,
      archivedAt: null,
    },
    orderBy: { updatedAt: "desc" },
    include: {
      heroSlots: { orderBy: { order: "asc" }, select: { id: true, labelRu: true, labelEn: true } },
      scenes: coverSceneSelect,
      _count: { select: { scenes: true, endings: true } },
      host: {
        select: {
          displayName: true,
          username: true,
        },
      },
    },
  });
}

export async function createHostGame(
  hostId: string,
  input: z.infer<typeof createGameSchema>,
) {
  const data = createGameSchema.parse(input);
  const slugBase = data.titleEn || data.titleRu;
  const slug = await createUniqueGameSlug(slugBase);

  return db.gameTemplate.create({
    data: {
      hostId,
      slug,
      titleRu: data.titleRu,
      titleEn: data.titleEn,
      descriptionRu: data.descriptionRu,
      descriptionEn: data.descriptionEn,
      status: GameStatus.DRAFT,
      visibility: data.visibility,
    },
  });
}

/** A private copy to edit, of an own game or of anybody's public one. */
export function duplicateGameForHost(hostId: string, sourceGameId: string) {
  return copyGame(hostId, sourceGameId, GameVisibility.PRIVATE);
}

async function copyGame(
  hostId: string,
  sourceGameId: string,
  visibility: GameVisibility,
) {
  const source = await db.gameTemplate.findFirst({
    where: { id: sourceGameId },
    include: {
      heroSlots: { orderBy: { order: "asc" } },
      traits: { orderBy: { order: "asc" } },
      variables: { orderBy: { order: "asc" } },
      endings: { orderBy: { order: "asc" } },
      skillTags: { orderBy: { order: "asc" } },
      heroRelations: true,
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
  });

  if (!source) {
    throw new GameError("Game not found", "NOT_FOUND");
  }

  const canDuplicate =
    source.hostId === hostId ||
    source.hostId === null ||
    source.visibility === GameVisibility.PUBLIC;

  if (!canDuplicate) {
    throw new GameError("Forbidden", "FORBIDDEN");
  }
  assertNotArchived(source);

  const isPublic = visibility === GameVisibility.PUBLIC;
  const slug = await createUniqueGameSlug(`${source.slug}-${isPublic ? "public" : "copy"}`);

  const copy = await db.$transaction(async (tx) => {
    const game = await tx.gameTemplate.create({
      data: {
        hostId,
        slug,
        titleRu: isPublic ? source.titleRu : `${source.titleRu} (копия)`,
        titleEn: isPublic ? source.titleEn : `${source.titleEn} (copy)`,
        descriptionRu: source.descriptionRu,
        descriptionEn: source.descriptionEn,
        coverUrl: source.coverUrl,
        masterNotes: source.masterNotes,
        status: GameStatus.DRAFT,
        visibility,
        traitPointsPerStat: source.traitPointsPerStat,
        defaultStrengthValue: source.defaultStrengthValue,
        defaultWeaknessValue: source.defaultWeaknessValue,
        generationSettings: source.generationSettings ?? Prisma.DbNull,
        diceConfig: asNullableJson(source.diceConfig),
        addOnData: asNullableJson(source.addOnData),
      },
    });

    const copiedSlots = await tx.gameHeroSlot.createManyAndReturn({
      data: source.heroSlots.map((slot) => ({
        gameId: game.id,
        order: slot.order,
        key: slot.key,
        labelRu: slot.labelRu,
        labelEn: slot.labelEn,
        strengthTraitRu: slot.strengthTraitRu,
        strengthTraitEn: slot.strengthTraitEn,
        strengthValue: slot.strengthValue,
        weaknessTraitRu: slot.weaknessTraitRu,
        weaknessTraitEn: slot.weaknessTraitEn,
        weaknessValue: slot.weaknessValue,
        tags: slot.tags,
      })),
      select: { id: true, key: true },
    });
    const slotIdByKey = new Map(copiedSlots.map((slot) => [slot.key, slot.id]));
    const sourceSlotKeys = new Map(source.heroSlots.map((slot) => [slot.id, slot.key]));
    const remapSlot = (slotId: string | null) =>
      slotId ? (slotIdByKey.get(sourceSlotKeys.get(slotId) ?? "") ?? null) : null;

    if (source.traits.length > 0) {
      await tx.gameTrait.createMany({
        data: source.traits.map((trait) => ({
          gameId: game.id,
          order: trait.order,
          key: trait.key,
          labelRu: trait.labelRu,
          labelEn: trait.labelEn,
        })),
      });
    }

    await copyGameStateRows(tx, source, game.id);
    await copyDiceRows(tx, source, game.id, remapSlot);

    for (const scene of source.scenes) {
      const created = await tx.gameScene.create({
        data: {
          gameId: game.id,
          order: scene.order,
          sceneKey: scene.sceneKey,
          type: scene.type,
          contentRu: scene.contentRu,
          contentEn: scene.contentEn,
          hostOnlyNotes: scene.hostOnlyNotes,
          imageUrl: scene.imageUrl,
          playerTaskRu: scene.playerTaskRu,
          playerTaskEn: scene.playerTaskEn,
          isHazardous: scene.isHazardous,
          hasPersonalEndings: scene.hasPersonalEndings,
          hiddenTable: asNullableJson(scene.hiddenTable),
          lostRoles: scene.lostRoles,
          addOnData: asNullableJson(scene.addOnData),
        },
      });

      if (scene.tasks.length > 0) {
        await tx.gameSceneTask.createMany({
          data: scene.tasks.map((task) => ({
            sceneId: created.id,
            order: task.order,
            key: task.key,
            textRu: task.textRu,
            textEn: task.textEn,
            heroSlotId: remapSlot(task.heroSlotId),
          })),
        });
      }

      if (scene.illustrations.length > 0) {
        await tx.gameSceneIllustration.createMany({
          data: scene.illustrations.map((illustration) => ({
            sceneId: created.id,
            order: illustration.order,
            imageUrl: illustration.imageUrl,
            labelRu: illustration.labelRu,
            labelEn: illustration.labelEn,
          })),
        });
      }

      await copySceneStateRows(tx, scene, created.id, remapSlot);
    }

    return game;
  });
  await copyGameImages(copy.id);
  return copy;
}

export async function assertGameHasScenes(gameId: string) {
  const sceneCount = await db.gameScene.count({ where: { gameId } });

  if (sceneCount === 0) {
    throw new GameError("Game has no scenes", "NO_SCENES");
  }
}

/** Call after the access check. */
export async function assertGameIsPlayable(gameId: string) {
  const blockers = playBlockers(checkGame(await loadEditorGame(gameId)));
  if (blockers.length > 0) throw new GameBrokenError([...new Set(blockers.map((item) => item.section))]);
}

export async function getEditableHostGame(hostId: string, gameId: string): Promise<EditorGame> {
  await assertGameIsEditable(hostId, gameId);
  return loadEditorGame(gameId);
}

export async function updateGameState(
  hostId: string,
  gameId: string,
  input: z.infer<typeof gameStateInputSchema>,
) {
  await assertGameIsEditable(hostId, gameId);
  return saveGameState(gameId, gameStateInputSchema.parse(input));
}

export async function updateGameDice(
  hostId: string,
  gameId: string,
  input: z.infer<typeof gameDiceInputSchema>,
) {
  await assertGameIsEditable(hostId, gameId);
  return saveGameDice(gameId, gameDiceInputSchema.parse(input));
}

export async function updateGameAddOns(hostId: string, gameId: string, input: unknown) {
  await assertGameIsEditable(hostId, gameId);
  return saveGameAddOns(gameId, updateAddOnsSchema.parse(input));
}

export async function updateGenerationSettings(
  hostId: string,
  gameId: string,
  input: z.infer<typeof generationSettingsSchema>,
) {
  await assertGameIsEditable(hostId, gameId);
  return saveGenerationSettings(gameId, generationSettingsSchema.parse(input));
}

const setupLabelSchema = z
  .object({
    id: z.string().max(64).optional(),
    labelRu: z.string().trim().max(80),
    labelEn: z.string().trim().max(80),
  })
  .refine((item) => Boolean(item.labelRu || item.labelEn), {
    message: "LABEL_REQUIRED",
  });

const heroSlotSetupSchema = setupLabelSchema
  .extend({
    strengthTraitRu: z.string().trim().max(80),
    strengthTraitEn: z.string().trim().max(80),
    strengthValue: z.number().int().min(1).max(10).default(5),
    weaknessTraitRu: z.string().trim().max(80),
    weaknessTraitEn: z.string().trim().max(80),
    weaknessValue: z.number().int().min(1).max(5).default(3),
  })
  .superRefine((slot, ctx) => {
    if (!slot.strengthTraitRu && !slot.strengthTraitEn) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "STRENGTH_REQUIRED",
        path: ["strengthTraitRu"],
      });
    }
    if (!slot.weaknessTraitRu && !slot.weaknessTraitEn) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "WEAKNESS_REQUIRED",
        path: ["weaknessTraitRu"],
      });
    }
    const strengthKey = (
      slot.strengthTraitEn || slot.strengthTraitRu
    ).toLowerCase();
    const weaknessKey = (
      slot.weaknessTraitEn || slot.weaknessTraitRu
    ).toLowerCase();
    if (strengthKey && weaknessKey && strengthKey === weaknessKey) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "STRENGTH_WEAKNESS_SAME",
        path: ["weaknessTraitRu"],
      });
    }
  });

export const updateGameSetupSchema = z
  .object({
    traitPointsPerStat: z.number().int().min(1).max(3).default(3),
    defaultStrengthValue: z.number().int().min(1).max(10).default(5),
    defaultWeaknessValue: z.number().int().min(1).max(5).default(3),
    heroSlots: z.array(heroSlotSetupSchema).max(24),
    traits: z.array(setupLabelSchema).min(MIN_TRAITS).max(20),
    isWithoutRoles: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    const hasEnoughHeroes = data.isWithoutRoles ? data.heroSlots.length === 0 : data.heroSlots.length >= MIN_HEROES;
    if (!hasEnoughHeroes) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "HEROES_MIN", path: ["heroSlots"] });
    }
    const strengthKeys = new Set<string>();
    const weaknessKeys = new Set<string>();

    for (const [index, slot] of data.heroSlots.entries()) {
      const strengthKey = (
        slot.strengthTraitEn || slot.strengthTraitRu
      ).toLowerCase();
      const weaknessKey = (
        slot.weaknessTraitEn || slot.weaknessTraitRu
      ).toLowerCase();

      if (strengthKey) {
        if (strengthKeys.has(strengthKey)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "DUPLICATE_STRENGTH",
            path: ["heroSlots", index, "strengthTraitRu"],
          });
        }
        strengthKeys.add(strengthKey);
      }

      if (weaknessKey) {
        if (weaknessKeys.has(weaknessKey)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "DUPLICATE_WEAKNESS",
            path: ["heroSlots", index, "weaknessTraitRu"],
          });
        }
        weaknessKeys.add(weaknessKey);
      }
    }
  });

export const importScenesSchema = z.object({
  mode: z.enum(["append", "replace"]).default("append"),
  masterNotes: z.string().trim().optional().default(""),
  scenes: z.array(importedSceneSchema).min(1).max(50),
});

export async function updateGameSetup(
  hostId: string,
  gameId: string,
  input: z.infer<typeof updateGameSetupSchema>,
) {
  await assertGameIsEditable(hostId, gameId);
  const data = updateGameSetupSchema.parse(input);

  return db.$transaction(async (tx) => {
    const existing = await tx.gameTemplate.findUniqueOrThrow({
      where: { id: gameId },
      select: {
        generationSettings: true,
        heroSlots: { select: { id: true, key: true, labelRu: true, labelEn: true } },
        traits: { select: { id: true, key: true } },
      },
    });
    const heroSlots = assignStableKeys(data.heroSlots, existing.heroSlots, "role");
    const traits = assignStableKeys(data.traits, existing.traits, "trait");

    await validateStateWith(tx, gameId, {
      traitKeys: traits.map((trait) => trait.key),
      heroSlots: heroSlots.map((slot, index) => ({
        id: slot.id ?? `new-slot-${index}`,
        key: slot.key,
      })),
    });

    const keptIds = new Set(heroSlots.map((slot) => slot.id));
    await releaseRemovedHeroes(
      tx,
      gameId,
      existing.heroSlots
        .filter((slot) => !keptIds.has(slot.id))
        .map(({ id, key, labelRu, labelEn }) => ({ id, key, name: labelRu || labelEn })),
    );

    await syncById(
      existing.heroSlots.map((slot) => slot.id),
      heroSlots,
      {
        remove: (ids) =>
          tx.gameHeroSlot.deleteMany({ where: { gameId, id: { in: ids } } }),
        update: (id, slot, index) =>
          tx.gameHeroSlot.update({
            where: { id },
            data: heroSlotData(slot, index),
          }),
        create: (slot, index) =>
          tx.gameHeroSlot.create({
            data: { gameId, ...heroSlotData(slot, index) },
          }),
      },
    );
    await syncById(
      existing.traits.map((trait) => trait.id),
      traits,
      {
        remove: (ids) =>
          tx.gameTrait.deleteMany({ where: { gameId, id: { in: ids } } }),
        update: (id, trait, index) =>
          tx.gameTrait.update({
            where: { id },
            data: traitData(trait, index),
          }),
        create: (trait, index) =>
          tx.gameTrait.create({ data: { gameId, ...traitData(trait, index) } }),
      },
    );

    return tx.gameTemplate.update({
      where: { id: gameId },
      data: {
        traitPointsPerStat: data.traitPointsPerStat,
        defaultStrengthValue: data.defaultStrengthValue,
        defaultWeaknessValue: data.defaultWeaknessValue,
        generationSettings: {
          ...(existing.generationSettings as Prisma.JsonObject | null),
          isWithoutRoles: data.isWithoutRoles,
        },
      },
      include: {
        heroSlots: { orderBy: { order: "asc" } },
        traits: { orderBy: { order: "asc" } },
      },
    });
  });
}

type SetupRow = z.infer<typeof setupLabelSchema>;

function heroSlotData(
  slot: z.infer<typeof heroSlotSetupSchema> & { key: string },
  index: number,
) {
  return {
    order: index + 1,
    key: slot.key,
    labelRu: slot.labelRu,
    labelEn: slot.labelEn,
    strengthTraitRu: slot.strengthTraitRu,
    strengthTraitEn: slot.strengthTraitEn,
    strengthValue: slot.strengthValue,
    weaknessTraitRu: slot.weaknessTraitRu,
    weaknessTraitEn: slot.weaknessTraitEn,
    weaknessValue: slot.weaknessValue,
  };
}

function traitData(trait: SetupRow & { key: string }, index: number) {
  return {
    order: index + 1,
    key: trait.key,
    labelRu: trait.labelRu,
    labelEn: trait.labelEn,
  };
}

export async function importGameScenes(
  hostId: string,
  gameId: string,
  input: z.infer<typeof importScenesSchema>,
) {
  await assertGameIsEditable(hostId, gameId);
  const data = importScenesSchema.parse(input);

  const replacedImages = data.mode === "replace" ? await listSceneImageUrls({ gameId }) : [];
  if (data.mode === "replace") {
    await db.gameScene.deleteMany({ where: { gameId } });
  }

  if (data.masterNotes) {
    await db.gameTemplate.update({
      where: { id: gameId },
      data: { masterNotes: data.masterNotes },
    });
  }

  const existing = await db.gameScene.findMany({
    where: { gameId },
    select: { sceneKey: true, order: true },
  });
  const existingKeys = new Set(existing.map((scene) => scene.sceneKey));
  let nextOrder = existing.reduce(
    (max, scene) => Math.max(max, scene.order),
    0,
  );

  for (const scene of data.scenes) {
    if (existingKeys.has(scene.sceneKey)) {
      throw new GameError("Scene key already exists", "SCENE_KEY_TAKEN");
    }
    existingKeys.add(scene.sceneKey);
    nextOrder += 1;

    const importedTasks =
      scene.tasks.length > 0
        ? scene.tasks
        : scene.playerTaskRu || scene.playerTaskEn
          ? [{ textRu: scene.playerTaskRu, textEn: scene.playerTaskEn }]
          : [];

    const created = await db.gameScene.create({
      data: {
        gameId,
        sceneKey: scene.sceneKey,
        order: nextOrder,
        type: scene.type,
        contentRu: scene.contentRu,
        contentEn: scene.contentEn,
        hostOnlyNotes: scene.hostOnlyNotes || null,
        imageUrl: scene.imageUrl || null,
        playerTaskRu: importedTasks[0]?.textRu || null,
        playerTaskEn: importedTasks[0]?.textEn || null,
      },
    });

    if (importedTasks.length > 0) {
      await db.gameSceneTask.createMany({
        data: importedTasks.map((task, index) => ({
          sceneId: created.id,
          order: index + 1,
          textRu: task.textRu,
          textEn: task.textEn,
        })),
      });
    }
  }

  await deleteReleasedImages(replacedImages);

  return db.gameScene.findMany({
    where: { gameId },
    orderBy: { order: "asc" },
    include: {
      tasks: { orderBy: { order: "asc" } },
      illustrations: { orderBy: { order: "asc" } },
    },
  });
}

export async function saveGeneratedGame(
  hostId: string,
  gameId: string,
  input: z.infer<typeof saveGenerationSchema>,
) {
  await assertGameIsEditable(hostId, gameId);
  const previousImages = await listSceneImageUrls({ gameId });
  await saveGeneration(gameId, input);
  await deleteReleasedImages(await withoutCurrentImages(previousImages, { gameId }));
}

/** Pictures that the game or scene no longer shows after a save. */
async function withoutCurrentImages(previous: string[], where: { gameId: string; id?: string }) {
  if (previous.length === 0) return [];
  const current = new Set(await listSceneImageUrls(where));
  return previous.filter((url) => !current.has(url));
}

export async function updateHostGame(
  hostId: string,
  gameId: string,
  input: z.infer<typeof updateGameSchema>,
) {
  await assertGameIsEditable(hostId, gameId);
  const data = updateGameSchema.parse(input);

  return db.gameTemplate.update({
    where: { id: gameId },
    data: {
      titleRu: data.titleRu,
      titleEn: data.titleEn,
      descriptionRu: data.descriptionRu,
      descriptionEn: data.descriptionEn,
      masterNotes: data.masterNotes || null,
    },
  });
}

export async function createGameScene(
  hostId: string,
  gameId: string,
  input: z.infer<typeof createSceneSchema>,
) {
  await assertGameIsEditable(hostId, gameId);
  const data = createSceneSchema.parse(input);

  const existingKey = await db.gameScene.findUnique({
    where: { gameId_sceneKey: { gameId, sceneKey: data.sceneKey } },
    select: { id: true },
  });

  if (existingKey) {
    throw new GameError("Scene key already exists", "SCENE_KEY_TAKEN");
  }

  const lastScene = await db.gameScene.findFirst({
    where: { gameId },
    orderBy: { order: "desc" },
    select: { order: true },
  });

  return db.gameScene.create({
    data: {
      gameId,
      sceneKey: data.sceneKey,
      order: (lastScene?.order ?? 0) + 1,
      type: data.type,
      contentRu: data.contentRu,
      contentEn: data.contentEn,
      hostOnlyNotes: data.hostOnlyNotes || null,
      playerTaskRu: null,
      playerTaskEn: null,
    },
  });
}

export async function updateGameScene(
  hostId: string,
  gameId: string,
  sceneId: string,
  input: z.infer<typeof updateSceneSchema>,
) {
  await assertGameIsEditable(hostId, gameId);
  const data = updateSceneSchema.parse(input);

  const scene = await db.gameScene.findFirst({
    where: { id: sceneId, gameId },
    select: { id: true },
  });

  if (!scene) {
    throw new GameError("Scene not found", "NOT_FOUND");
  }

  const previousImages = await listSceneImageUrls({ gameId, id: sceneId });

  const result = await db.$transaction(async (tx) => {
    const heroSlotIds = new Set(
      (
        await tx.gameHeroSlot.findMany({
          where: { gameId },
          select: { id: true },
        })
      ).map((slot) => slot.id),
    );
    let warnings: ValidationIssueDto[] = [];

    if (data.checks || data.outcomes || data.hiddenTable) {
      const stored = await tx.gameScene.findUniqueOrThrow({
        where: { id: sceneId },
        select: {
          checks: { orderBy: { order: "asc" } },
          outcomes: { orderBy: { order: "asc" } },
        },
      });
      const keepSlot = (slotId: string | null | undefined) =>
        slotId && heroSlotIds.has(slotId) ? slotId : null;
      const taskByKey = new Map(data.tasks.flatMap((task) => (task.key ? [[task.key, task] as const] : [])));
      const checks = (data.checks ?? stored.checks.map(toCheckDto)).map((check) => ({
        ...check,
        taskKey: check.taskKey && taskByKey.has(check.taskKey) ? check.taskKey : null,
        // The hero of the task rolls for it.
        heroSlotId: keepSlot((check.taskKey ? taskByKey.get(check.taskKey) : check)?.heroSlotId),
        favoredSlotId: keepSlot(check.favoredSlotId),
      }));
      const outcomes = data.outcomes ?? stored.outcomes.map(toOutcomeDto);
      warnings = await validateStateWith(tx, gameId, {
        scene: {
          id: sceneId,
          checks,
          outcomes,
          isHazardous: data.isHazardous,
          hiddenTable: data.hiddenTable,
        },
      });
      await syncSceneChecksAndOutcomes(tx, sceneId, checks, outcomes);
    }

    await tx.gameSceneTask.deleteMany({ where: { sceneId } });
    await tx.gameSceneIllustration.deleteMany({ where: { sceneId } });

    if (data.tasks.length > 0) {
      await tx.gameSceneTask.createMany({
        data: data.tasks.map((task, index) => ({
          sceneId,
          order: index + 1,
          key: task.key,
          textRu: task.textRu,
          textEn: task.textEn,
          heroSlotId:
            task.heroSlotId && heroSlotIds.has(task.heroSlotId)
              ? task.heroSlotId
              : null,
        })),
      });
    }

    if (data.illustrations.length > 0) {
      await tx.gameSceneIllustration.createMany({
        data: data.illustrations
          .filter((illustration) => illustration.imageUrl || illustration.labelRu || illustration.labelEn)
          .map((illustration, index) => ({
            sceneId,
            order: index + 1,
            imageUrl: illustration.imageUrl || null,
            labelRu: illustration.labelRu,
            labelEn: illustration.labelEn,
          })),
      });
    }

    const updated = await tx.gameScene.update({
      where: { id: sceneId },
      data: {
        type: data.type,
        contentRu: data.contentRu,
        contentEn: data.contentEn,
        hostOnlyNotes: data.hostOnlyNotes,
        imageUrl: data.imageUrl || null,
        playerTaskRu: data.tasks[0]?.textRu || null,
        playerTaskEn: data.tasks[0]?.textEn || null,
        // Saving the scene is how the host confirms its tasks after a hero was removed.
        lostRoles: [],
        ...sceneDiceData(data),
      },
      include: {
        tasks: { orderBy: { order: "asc" } },
        illustrations: { orderBy: { order: "asc" } },
        checks: { orderBy: { order: "asc" } },
        outcomes: { orderBy: { order: "asc" } },
      },
    });

    return { scene: toEditorSceneDto(updated), warnings };
  });
  await deleteReleasedImages(await withoutCurrentImages(previousImages, { gameId, id: sceneId }));
  return result;
}

export async function deleteGameScene(
  hostId: string,
  gameId: string,
  sceneId: string,
) {
  await assertGameIsEditable(hostId, gameId);

  const scene = await db.gameScene.findFirst({
    where: { id: sceneId, gameId },
    select: { id: true },
  });

  if (!scene) {
    throw new GameError("Scene not found", "NOT_FOUND");
  }

  const images = await listSceneImageUrls({ gameId, id: sceneId });
  await db.gameScene.delete({ where: { id: sceneId } });
  await deleteReleasedImages(images);
}

function assertNotArchived(game: { archivedAt: Date | null }) {
  if (game.archivedAt) throw new GameError("The game is archived", "ARCHIVED");
}

export async function assertGameIsEditable(hostId: string, gameId: string) {
  const game = await db.gameTemplate.findUnique({
    where: { id: gameId },
    select: { hostId: true, visibility: true, archivedAt: true },
  });

  if (!game) {
    throw new GameError("Game not found", "NOT_FOUND");
  }

  if (game.hostId !== hostId) {
    throw new GameError("Forbidden", "FORBIDDEN");
  }
  assertNotArchived(game);

  if (game.visibility === GameVisibility.PUBLIC) {
    throw new GameError("Public games cannot be edited", "NOT_EDITABLE");
  }

  return game;
}

/** Publishes a read-only copy; the private game stays with its author and can be edited further. */
export async function publishGameCopy(hostId: string, gameId: string) {
  await assertGameIsEditable(hostId, gameId);
  await assertGameHasScenes(gameId);
  await assertGameIsPlayable(gameId);
  return copyGame(hostId, gameId, GameVisibility.PUBLIC);
}

export async function assertHostOwnsGame(hostId: string, gameId: string) {
  const game = await db.gameTemplate.findUnique({
    where: { id: gameId },
    select: { hostId: true },
  });

  if (!game) {
    throw new GameError("Game not found", "NOT_FOUND");
  }

  if (game.hostId !== hostId) {
    throw new GameError("Forbidden", "FORBIDDEN");
  }

  return game;
}

export async function assertHostCanRunGame(hostId: string, gameId: string) {
  const game = await db.gameTemplate.findUnique({
    where: { id: gameId },
    select: { hostId: true, status: true, visibility: true, archivedAt: true },
  });

  if (!game) {
    throw new GameError("Game not found", "NOT_FOUND");
  }

  if (game.hostId !== hostId && game.visibility !== GameVisibility.PUBLIC) {
    throw new GameError("Forbidden", "FORBIDDEN");
  }
  assertNotArchived(game);
  return game;
}
