/** Pure rules for the dice data of a game: relation pairs and references to skill keys. */

type Pair = { slotAId: string; slotBId: string };

/** A pair is stored once, so the smaller id always goes first. */
export function normalisePair<T extends Pair>(relation: T): T {
  const { slotAId, slotBId } = relation;
  return slotAId <= slotBId ? relation : { ...relation, slotAId: slotBId, slotBId: slotAId };
}

/** New key of a stored skill key; null when the skill is gone. */
export type TagRemap = (key: string) => string | null;

type StoredSkill = { id: string; key: string };
type NextSkill = { id?: string; key: string };

export function buildTagRemap(existing: StoredSkill[], next: NextSkill[]): TagRemap {
  const nextById = new Map(next.flatMap((skill) => (skill.id ? [[skill.id, skill.key] as const] : [])));
  const nextKeys = new Set(next.map((skill) => skill.key));
  const changes = new Map<string, string | null>();
  for (const { id, key } of existing) {
    const renamed = nextById.get(id);
    if (renamed !== undefined) changes.set(key, renamed);
    // A skill removed and added again under the same key keeps its references.
    else if (!nextKeys.has(key)) changes.set(key, null);
  }
  return (key) => (changes.has(key) ? (changes.get(key) ?? null) : key);
}

/** Applies all changes at once, so two swapped keys do not collapse into one. */
export function remapTags(tags: string[], remap: TagRemap): string[] {
  return [...new Set(tags.map(remap).filter((key): key is string => key !== null))];
}

/** Relations of a copied game; a pair with a hero that was not copied is dropped. */
export function remapRelations<T extends Pair>(relations: T[], remapSlot: (slotId: string) => string | null): T[] {
  return relations.flatMap((relation) => {
    const slotAId = remapSlot(relation.slotAId);
    const slotBId = remapSlot(relation.slotBId);
    return slotAId && slotBId ? [normalisePair({ ...relation, slotAId, slotBId })] : [];
  });
}
