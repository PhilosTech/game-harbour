// Mirrors the key backfill in migration 20261220120000_game_state_and_bonus_scale.
const CYRILLIC_TO_LATIN: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z",
  и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r",
  с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh",
  щ: "shch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
};

const MAX_KEY_LENGTH = 48;

type SetupLabel = { labelRu: string; labelEn: string };

function toSnakeKey(text: string): string {
  return text
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function baseKey({ labelRu, labelEn }: SetupLabel, fallback: string): string {
  const english = labelEn.toLowerCase();
  const source = /[a-z0-9]/.test(english)
    ? english
    : Array.from(labelRu.toLowerCase(), (char) => CYRILLIC_TO_LATIN[char] ?? char).join("");
  const key = toSnakeKey(source);

  if (!key) return fallback;
  const prefixed = /^[0-9]/.test(key) ? `${fallback}_${key}` : key;
  return prefixed.slice(0, MAX_KEY_LENGTH);
}

/** Latin snake_case keys unique within the list; duplicates get `_2`, `_3`... */
export function createSetupKeys(items: SetupLabel[], fallback: string): string[] {
  const used = new Set<string>();

  return items.map((item) => {
    const base = baseKey(item, fallback);
    let candidate = base;
    let suffix = 1;
    while (used.has(candidate)) {
      suffix += 1;
      candidate = `${base}_${suffix}`;
    }
    used.add(candidate);
    return candidate;
  });
}
