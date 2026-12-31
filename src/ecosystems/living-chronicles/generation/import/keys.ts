/** Canonical form of every key taken from an AI answer or matched against host data. */
export function normalizeKey(value: string): string {
  return value.trim().toLowerCase().replace(/\s*:\s*/g, ":").replace(/\s+/g, "_");
}
