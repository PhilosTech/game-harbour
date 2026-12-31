/** Canonical form of every key taken from an AI answer or matched against host data. */
export function normalizeKey(value: string): string {
  return value.trim().toLowerCase().replace(/\s*:\s*/g, ":").replace(/\s+/g, "_");
}

/** A relation is unordered, so both spellings of a pair give one key. */
export function pairKey({ roleA, roleB }: { roleA: string; roleB: string }): string {
  return [normalizeKey(roleA), normalizeKey(roleB)].sort().join("+");
}
