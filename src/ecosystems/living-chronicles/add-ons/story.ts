import type { GenerationLanguage } from "@/ecosystems/living-chronicles/generation/types";

/** Languages the game is written in: the ones its title is filled in for. */
export function gameLanguages({ titleRu, titleEn }: { titleRu: string; titleEn: string }): GenerationLanguage[] {
  const languages: GenerationLanguage[] = [...(titleRu ? (["ru"] as const) : []), ...(titleEn ? (["en"] as const) : [])];
  return languages.length > 0 ? languages : ["ru", "en"];
}
