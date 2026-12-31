import { readGameLevel } from "@/ecosystems/living-chronicles/lib/generation-settings";
import type { GameDiceDto, ValidationIssueDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { db } from "@/lib/db";
import { buildTagRemap, normalisePair, remapTags } from "./dice-rows";
import { writeDiceConfig, writeHeroRelations, writeHeroTags, writeSkillTags } from "./game-dice-writers";
import { diceConfigSchema, type GameDiceInput } from "./game-state-schemas";
import { GameStateInvalidError, validateStateWith } from "./game-state-service";

export async function getGameDice(gameId: string): Promise<GameDiceDto> {
  const game = await db.gameTemplate.findUniqueOrThrow({
    where: { id: gameId },
    select: {
      generationSettings: true,
      diceConfig: true,
      skillTags: { orderBy: { order: "asc" }, select: { id: true, key: true, labelRu: true, labelEn: true } },
      heroSlots: { orderBy: { order: "asc" }, select: { id: true, tags: true } },
      heroRelations: { select: { id: true, slotAId: true, slotBId: true, kind: true, noteRu: true, noteEn: true } },
    },
  });
  let warnings: ValidationIssueDto[] = [];
  try {
    warnings = await validateStateWith(db, gameId, {});
  } catch (error) {
    // Stored errors surface on the next save.
    if (!(error instanceof GameStateInvalidError)) throw error;
  }
  const config = diceConfigSchema.safeParse(game.diceConfig);
  return {
    level: readGameLevel(game.generationSettings),
    diceConfig: config.success ? config.data : null,
    skills: game.skillTags,
    heroTags: game.heroSlots.map((slot) => ({ slotId: slot.id, tags: slot.tags })),
    relations: game.heroRelations,
    warnings,
  };
}

/** The caller has checked that the host may edit this game. */
export async function saveGameDice(gameId: string, input: GameDiceInput): Promise<GameDiceDto> {
  const warnings = await db.$transaction(async (tx) => {
    const stored = await tx.gameTemplate.findUniqueOrThrow({
      where: { id: gameId },
      select: {
        skillTags: { select: { id: true, key: true } },
        heroSlots: { orderBy: { order: "asc" }, select: { id: true, key: true, tags: true } },
      },
    });
    const remapTag = buildTagRemap(stored.skillTags, input.skills);
    const nextTags = new Map(input.heroTags.map((hero) => [hero.slotId, hero.tags]));
    // Validated before writing, so broken input is reported as issues and not as a database error.
    const result = await validateStateWith(tx, gameId, {
      skillTags: input.skills.map((skill) => skill.key),
      heroSlots: stored.heroSlots.map((slot) => ({
        ...slot,
        tags: nextTags.get(slot.id) ?? remapTags(slot.tags, remapTag),
      })),
      relations: input.relations.map(normalisePair),
      remapTag,
    });

    await writeDiceConfig(tx, gameId, input.diceConfig);
    await writeSkillTags(tx, gameId, input.skills);
    await writeHeroTags(tx, gameId, input.heroTags);
    await writeHeroRelations(tx, gameId, input.relations);
    return result;
  });

  return { ...(await getGameDice(gameId)), warnings };
}
