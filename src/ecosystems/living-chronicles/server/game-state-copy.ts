import {
  Prisma,
  type GameEnding,
  type GameHeroRelation,
  type GameSceneCheck,
  type GameSceneOutcome,
  type GameSkillTag,
  type GameVariable,
} from "@prisma/client";

import { remapRelations } from "./dice-rows";

type Tx = Prisma.TransactionClient;

const asJson = (value: Prisma.JsonValue) => value as Prisma.InputJsonValue;

/** Prisma reads a null Json column as null but needs DbNull to write one. */
export const asNullableJson = (value: Prisma.JsonValue) => (value === null ? Prisma.DbNull : asJson(value));

/** Copies variables and endings when a game is duplicated. */
export async function copyGameStateRows(
  tx: Tx,
  source: { variables: GameVariable[]; endings: GameEnding[] },
  gameId: string,
): Promise<void> {
  if (source.variables.length > 0) {
    await tx.gameVariable.createMany({
      data: source.variables.map((variable) => ({
        gameId,
        order: variable.order,
        key: variable.key,
        labelRu: variable.labelRu,
        labelEn: variable.labelEn,
        kind: variable.kind,
        minValue: variable.minValue,
        maxValue: variable.maxValue,
        initialValue: asJson(variable.initialValue),
        options: asNullableJson(variable.options),
        visibleToPlayers: variable.visibleToPlayers,
      })),
    });
  }
  if (source.endings.length > 0) {
    await tx.gameEnding.createMany({
      data: source.endings.map((ending) => ({
        gameId,
        order: ending.order,
        key: ending.key,
        titleRu: ending.titleRu,
        titleEn: ending.titleEn,
        conditions: asJson(ending.conditions),
        isFallback: ending.isFallback,
        leaningRu: ending.leaningRu,
        leaningEn: ending.leaningEn,
        epilogueRu: ending.epilogueRu,
        epilogueEn: ending.epilogueEn,
      })),
    });
  }
}

/** Copies skills and relations; hero tags travel with the copied slots. */
export async function copyDiceRows(
  tx: Tx,
  source: { skillTags: GameSkillTag[]; heroRelations: GameHeroRelation[] },
  gameId: string,
  remapSlot: (heroSlotId: string | null) => string | null,
): Promise<void> {
  if (source.skillTags.length > 0) {
    await tx.gameSkillTag.createMany({
      data: source.skillTags.map(({ order, key, labelRu, labelEn }) => ({ gameId, order, key, labelRu, labelEn })),
    });
  }
  const relations = remapRelations(source.heroRelations, remapSlot);
  if (relations.length > 0) {
    await tx.gameHeroRelation.createMany({
      data: relations.map(({ slotAId, slotBId, kind, noteRu, noteEn }) => ({
        gameId,
        slotAId,
        slotBId,
        kind,
        noteRu,
        noteEn,
      })),
    });
  }
}

/** Copies a scene's checks and outcomes, pointing role checks at the copied hero slots. */
export async function copySceneStateRows(
  tx: Tx,
  source: { checks: GameSceneCheck[]; outcomes: GameSceneOutcome[] },
  sceneId: string,
  remapSlot: (heroSlotId: string | null) => string | null,
): Promise<void> {
  if (source.checks.length > 0) {
    await tx.gameSceneCheck.createMany({
      data: source.checks.map((check) => ({
        sceneId,
        order: check.order,
        group: check.group,
        mode: check.mode,
        die: check.die,
        traitKey: check.traitKey,
        dc: check.dc,
        heroSlotId: remapSlot(check.heroSlotId),
        requiredTag: check.requiredTag,
        favoredSlotId: remapSlot(check.favoredSlotId),
        taskKey: check.taskKey,
        labelRu: check.labelRu,
        labelEn: check.labelEn,
      })),
    });
  }
  if (source.outcomes.length > 0) {
    await tx.gameSceneOutcome.createMany({
      data: source.outcomes.map((outcome) => ({
        sceneId,
        order: outcome.order,
        labelRu: outcome.labelRu,
        labelEn: outcome.labelEn,
        group: outcome.group,
        match: asNullableJson(outcome.match),
        textRu: outcome.textRu,
        textEn: outcome.textEn,
        effects: asJson(outcome.effects),
      })),
    });
  }
}
