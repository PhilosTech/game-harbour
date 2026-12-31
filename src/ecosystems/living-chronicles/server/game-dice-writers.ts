/**
 * Writers of the dice data inside a given transaction. They do not validate:
 * the caller runs validateStateWith in the same transaction.
 * Check fields (requiredTag, favoredSlotId) are written by checkData in game-state-service.
 */
import { Prisma } from "@prisma/client";
import type { DiceConfig, HiddenRow } from "@/ecosystems/living-chronicles/game-state";
import { buildTagRemap, normalisePair, remapTags } from "./dice-rows";
import type { GameDiceInput } from "./game-state-schemas";
import { syncById } from "./sync-by-id";

type Tx = Prisma.TransactionClient;

export async function writeDiceConfig(tx: Tx, gameId: string, config: DiceConfig | null): Promise<void> {
  await tx.gameTemplate.update({ where: { id: gameId }, data: { diceConfig: config ?? Prisma.DbNull } });
}

/**
 * Upserts the skill dictionary by id. Renamed keys are followed and removed ones
 * cleared in hero tags and required skills of checks.
 */
export async function writeSkillTags(tx: Tx, gameId: string, skills: GameDiceInput["skills"]): Promise<void> {
  const existing = await tx.gameSkillTag.findMany({ where: { gameId }, select: { id: true, key: true } });
  const remap = buildTagRemap(existing, skills);
  const data = (row: GameDiceInput["skills"][number], index: number) => ({
    order: index + 1,
    key: row.key,
    labelRu: row.labelRu,
    labelEn: row.labelEn,
  });
  // Keys are unique per game, so renamed rows step aside first: skills may swap keys.
  const renamed = existing.filter((row) => skills.some((skill) => skill.id === row.id && skill.key !== row.key));
  for (const { id } of renamed) await tx.gameSkillTag.update({ where: { id }, data: { key: `renaming:${id}` } });
  await syncById(
    existing.map((row) => row.id),
    skills,
    {
      remove: (ids) => tx.gameSkillTag.deleteMany({ where: { gameId, id: { in: ids } } }),
      update: (id, row, index) => tx.gameSkillTag.update({ where: { id }, data: data(row, index) }),
      create: (row, index) => tx.gameSkillTag.create({ data: { gameId, ...data(row, index) } }),
    },
  );

  const changed = existing.map((row) => row.key).filter((key) => remap(key) !== key);
  if (changed.length === 0) return;

  const slots = await tx.gameHeroSlot.findMany({
    where: { gameId, tags: { hasSome: changed } },
    select: { id: true, tags: true },
  });
  for (const slot of slots) {
    await tx.gameHeroSlot.update({ where: { id: slot.id }, data: { tags: remapTags(slot.tags, remap) } });
  }
  // Ids are collected before any update, so swapped keys are not remapped twice.
  const checks = await tx.gameSceneCheck.findMany({
    where: { scene: { gameId }, requiredTag: { in: changed } },
    select: { id: true, requiredTag: true },
  });
  for (const key of changed) {
    const ids = checks.filter((check) => check.requiredTag === key).map((check) => check.id);
    if (ids.length > 0) {
      await tx.gameSceneCheck.updateMany({ where: { id: { in: ids } }, data: { requiredTag: remap(key) } });
    }
  }
}

/** Replaces the tags of the listed slots; slots of other games are ignored. */
export async function writeHeroTags(tx: Tx, gameId: string, heroTags: GameDiceInput["heroTags"]): Promise<void> {
  for (const { slotId, tags } of heroTags) {
    await tx.gameHeroSlot.updateMany({ where: { id: slotId, gameId }, data: { tags: [...new Set(tags)] } });
  }
}

/** Replaces all relations of the game; nothing refers to a relation row. */
export async function writeHeroRelations(
  tx: Tx,
  gameId: string,
  relations: GameDiceInput["relations"],
): Promise<void> {
  await tx.gameHeroRelation.deleteMany({ where: { gameId } });
  if (relations.length === 0) return;
  await tx.gameHeroRelation.createMany({
    data: relations.map(normalisePair).map(({ slotAId, slotBId, kind, noteRu, noteEn }) => ({
      gameId,
      slotAId,
      slotBId,
      kind,
      noteRu,
      noteEn,
    })),
  });
}

export type SceneDiceInput = { isHazardous?: boolean; hasPersonalEndings?: boolean; hiddenTable?: HiddenRow[] | null };

/** Scene columns for create/update; an absent field stays as stored. */
export function sceneDiceData({ isHazardous, hasPersonalEndings, hiddenTable }: SceneDiceInput) {
  return {
    isHazardous,
    hasPersonalEndings,
    hiddenTable: hiddenTable === undefined ? undefined : hiddenTable?.length ? hiddenTable : Prisma.DbNull,
  };
}

export async function writeSceneDice(tx: Tx, gameId: string, sceneId: string, input: SceneDiceInput): Promise<void> {
  await tx.gameScene.updateMany({ where: { id: sceneId, gameId }, data: sceneDiceData(input) });
}
