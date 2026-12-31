import type { HeroRelationDto, GameDiceDto, SkillTagDto } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { toEditorRows, type EditorRow } from "./editor-rows";

export type SkillRow = EditorRow<SkillTagDto>;
export type RelationRow = EditorRow<HeroRelationDto>;

/** Editor state. Heroes point at skill rows, not keys, so renaming a key keeps the choice. */
export type DiceDraft = {
  diceConfig: GameDiceDto["diceConfig"];
  skills: SkillRow[];
  heroSkills: Record<string, string[]>;
  relations: RelationRow[];
};

export function toDiceDraft(dto: GameDiceDto): DiceDraft {
  const skills = toEditorRows(dto.skills);
  const idByKey = new Map(skills.map((skill) => [skill.key, skill.clientId]));
  return {
    diceConfig: dto.diceConfig,
    skills,
    heroSkills: Object.fromEntries(
      dto.heroTags.map((hero) => [hero.slotId, hero.tags.flatMap((key) => idByKey.get(key) ?? [])]),
    ),
    relations: toEditorRows(dto.relations),
  };
}

/** `slotIds` are the saved heroes: links to removed ones are left out. */
export function toDiceInput(draft: DiceDraft, slotIds: string[]) {
  const keyById = new Map(draft.skills.map((skill) => [skill.clientId, skill.key]));
  const known = new Set(slotIds);
  return {
    diceConfig: draft.diceConfig,
    skills: draft.skills.map(({ id, key, labelRu, labelEn }) => ({ id, key, labelRu, labelEn })),
    heroTags: slotIds.map((slotId) => ({
      slotId,
      tags: (draft.heroSkills[slotId] ?? []).flatMap((clientId) => keyById.get(clientId) ?? []),
    })),
    relations: draft.relations
      .filter((relation) => known.has(relation.slotAId) && known.has(relation.slotBId))
      .map(({ slotAId, slotBId, kind, noteRu, noteEn }) => ({ slotAId, slotBId, kind, noteRu, noteEn })),
  };
}
