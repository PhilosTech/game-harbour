import type { GenerationGameData, GenerationLanguage, GenerationParams, ImportProblem } from "../types";
import { normalizeKey } from "./keys";
import { problem } from "./problems";

export type ImportContext = {
  params: GenerationParams;
  data: GenerationGameData;
  /** Concrete words from the prompt's explanations and examples. */
  forbiddenWords: string[];
};

const SUFFIX: Record<GenerationLanguage, "Ru" | "En"> = { ru: "Ru", en: "En" };

type Localized<F extends string> = Record<`${F}Ru` | `${F}En`, string>;

export function missingTexts<F extends string>(
  item: Localized<F>,
  field: F,
  path: string,
  languages: GenerationLanguage[],
): ImportProblem[] {
  return languages
    .map((language) => `${field}${SUFFIX[language]}` as const)
    .filter((name) => !item[name])
    .map((name) => problem("error", "text_missing", `${path}.${name}`, `"${name}" is empty`, { field: name }));
}

/** Maps a key from the answer to the host's own spelling; unknown keys stay as they are. */
export function heroKeyResolver(data: GenerationGameData) {
  const keys = new Map(data.heroes.map((hero) => [normalizeKey(hero.key), hero.key]));
  return (key: string) => keys.get(normalizeKey(key)) ?? key;
}
