import { Prisma } from "@prisma/client";
import type { z } from "zod";
import { toGenerationGameData } from "@/ecosystems/living-chronicles/generation/draft/game-data";
import { db } from "@/lib/db";
import {
  checkData,
  endingData,
  outcomeData,
  validateStateWith,
  variableData,
} from "./game-state-service";
import { sceneDiceData, writeHeroRelations, writeHeroTags, writeSkillTags } from "./game-dice-writers";
import { planDiceSave } from "./generation-dice-rows";
import { buildGenerationRows, planAppend, prepareGeneration, saveGenerationSchema } from "./generation-rows";

type Tx = Prisma.TransactionClient;

const ordered = <T>(items: T[]) => items.map((item, index) => ({ ...item, order: index + 1 }));

async function loadGame(tx: Tx, gameId: string) {
  return tx.gameTemplate.findUniqueOrThrow({
    where: { id: gameId },
    include: {
      heroSlots: { orderBy: { order: "asc" } },
      traits: { orderBy: { order: "asc" } },
      variables: { select: { key: true, order: true } },
      endings: { select: { key: true, order: true, isFallback: true } },
      scenes: { select: { sceneKey: true, order: true } },
      skillTags: { orderBy: { order: "asc" }, select: { id: true, key: true, labelRu: true, labelEn: true } },
      heroRelations: { select: { slotAId: true, slotBId: true, kind: true, noteRu: true, noteEn: true } },
    },
  });
}

const lastOrder = (rows: { order: number }[]) => rows.reduce((max, row) => Math.max(max, row.order), 0);

/** The caller has checked that the host may edit this game. */
export async function saveGeneration(gameId: string, input: z.infer<typeof saveGenerationSchema>): Promise<void> {
  const data = saveGenerationSchema.parse(input);
  const isReplace = data.mode === "replace";

  await db.$transaction(
    async (tx) => {
      const game = await loadGame(tx, gameId);
      const prepared = prepareGeneration(data, toGenerationGameData({ ...game, skills: game.skillTags }));
      const kept = isReplace ? { variables: [], endings: [], scenes: [] } : game;
      const skeleton = isReplace
        ? prepared.skeleton
        : planAppend(prepared.skeleton, {
            sceneKeys: game.scenes.map((scene) => scene.sceneKey),
            variableKeys: game.variables.map((variable) => variable.key),
            endingKeys: game.endings.map((ending) => ending.key),
            hasFallback: game.endings.some((ending) => ending.isFallback),
          });
      const slotIdByKey = new Map(game.heroSlots.map((slot) => [slot.key, slot.id]));
      const rows = buildGenerationRows(skeleton, prepared.texts, slotIdByKey);
      const dice = planDiceSave(data.mode, skeleton, data.params.level, {
        skills: game.skillTags,
        slots: game.heroSlots,
        relations: game.heroRelations,
      });

      if (isReplace) {
        await tx.gameScene.deleteMany({ where: { gameId } });
        await tx.gameVariable.deleteMany({ where: { gameId } });
        await tx.gameEnding.deleteMany({ where: { gameId } });
      }

      // Before the new checks exist, so removed skills are not cleared from them.
      if (dice.skills) await writeSkillTags(tx, gameId, dice.skills);
      await writeHeroTags(tx, gameId, dice.heroTags);
      if (dice.relations) await writeHeroRelations(tx, gameId, dice.relations);

      const variableStart = lastOrder(kept.variables);
      await tx.gameVariable.createMany({
        data: rows.variables.map((row, index) => ({ gameId, ...variableData(row, variableStart + index) })),
      });
      const endingStart = lastOrder(kept.endings);
      await tx.gameEnding.createMany({
        data: rows.endings.map((row, index) => ({ gameId, ...endingData(row, endingStart + index) })),
      });

      const sceneStart = lastOrder(kept.scenes);
      for (const [index, scene] of rows.scenes.entries()) {
        const { tasks, checks, outcomes, illustrations, hostOnlyNotes, isHazardous, hasPersonalEndings, hiddenTable, ...fields } =
          scene;
        await tx.gameScene.create({
          data: {
            ...fields,
            ...sceneDiceData({ isHazardous, hasPersonalEndings, hiddenTable }),
            gameId,
            order: sceneStart + index + 1,
            hostOnlyNotes: hostOnlyNotes || null,
            playerTaskRu: tasks[0]?.textRu || null,
            playerTaskEn: tasks[0]?.textEn || null,
            tasks: { create: ordered(tasks) },
            checks: { create: checks.map(checkData) },
            outcomes: { create: outcomes.map(outcomeData) },
            illustrations: { create: ordered(illustrations) },
          },
        });
      }

      const notes = skeleton.masterNotes;
      const stored = game.generationSettings;
      const settings = typeof stored === "object" && stored !== null && !Array.isArray(stored) ? stored : {};
      await tx.gameTemplate.update({
        where: { id: gameId },
        data: {
          generationSettings: { ...settings, ...data.params },
          // Goals and items point at the replaced scenes.
          ...(isReplace ? { addOnData: Prisma.DbNull } : {}),
          masterNotes: isReplace
            ? notes || game.masterNotes
            : [game.masterNotes, notes].filter(Boolean).join("\n\n") || null,
        },
      });
      // The whole resulting game must be valid, or nothing is saved.
      await validateStateWith(tx, gameId, {});
    },
    { timeout: 30_000 },
  );
}
