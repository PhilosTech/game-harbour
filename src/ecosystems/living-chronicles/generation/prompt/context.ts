import type { GenerationGameData, GenerationLanguage, GenerationParams } from "../types";

export type PromptContext = {
  gameData: GenerationGameData;
  params: GenerationParams;
  hasHeroes: boolean;
  /** Relations need the extended level and a pair of roles. */
  hasRelations: boolean;
  /** Picks the text in the language the prompt itself is written in. */
  t: (ru: string, en: string) => string;
  /** Field names for the requested languages only, e.g. "content" -> ["contentRu"]. */
  fields: (base: string) => string[];
};

export const LANGUAGE_SUFFIX: Record<GenerationLanguage, string> = { ru: "Ru", en: "En" };

export function createPromptContext(
  gameData: GenerationGameData,
  params: GenerationParams,
  locale: GenerationLanguage,
): PromptContext {
  return {
    gameData,
    params,
    hasHeroes: gameData.heroes.length > 0,
    hasRelations: params.level === "EXTENDED" && gameData.heroes.length > 1,
    t: (ru, en) => (locale === "ru" ? ru : en),
    fields: (base) => params.languages.map((language) => base + LANGUAGE_SUFFIX[language]),
  };
}

export function joinSections(sections: (string | null)[]): string {
  return sections.filter(Boolean).join("\n\n");
}

export function section(title: string, lines: (string | null)[]): string {
  return [`## ${title}`, ...lines.filter(Boolean)].join("\n");
}
