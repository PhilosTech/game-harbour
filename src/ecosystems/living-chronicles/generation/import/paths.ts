import { normalizeKey } from "./keys";

function itemKey(item: unknown): string | null {
  if (typeof item !== "object" || item === null) return null;
  const record = item as Record<string, unknown>;
  const found = record.sceneKey ?? record.key ?? record.group ?? record.variableKey;
  return typeof found === "string" && found.trim() ? normalizeKey(found) : null;
}

/** Turns a zod path into a key path such as "scene_04.outcomes.failure.match". */
export function keyPath(root: unknown, path: PropertyKey[]): string {
  const parts: string[] = [];
  let node = root;
  for (const segment of path) {
    node = typeof node === "object" && node !== null ? (node as Record<PropertyKey, unknown>)[segment] : undefined;
    // Effects and conditions have no identity of their own, so they stay numbered.
    const parent = parts.at(-1);
    const isNumbered = parent === "effects" || parent === "conditions";
    parts.push(typeof segment === "number" && !isNumbered ? (itemKey(node) ?? String(segment)) : String(segment));
  }
  if (parts[0] === "scenes" && parts.length > 1) parts.shift();
  return parts.join(".");
}
