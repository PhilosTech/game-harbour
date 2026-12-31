import { GENERATION_FORMAT_VERSION, type GenerationLanguage, type GenerationParams, type ImportProblem } from "../types";
import { createPromptContext, joinSections, section } from "./context";
import { buildJsonRules, sampleBlock } from "./json-rules";

export type GenerationPass = "skeleton" | "texts";

const EMPTY_GAME = {
  titleRu: "",
  titleEn: "",
  descriptionRu: "",
  descriptionEn: "",
  masterNotes: "",
  heroes: [],
  traits: [],
};

/** Sent into the same AI chat, so the game data and the format are already known there. */
export function buildFixPrompt(
  pass: GenerationPass,
  problems: ImportProblem[],
  params: GenerationParams,
  locale: GenerationLanguage = "ru",
): string {
  const context = createPromptContext(EMPTY_GAME, params, locale);
  const { t } = context;
  const lists = pass === "skeleton" ? ["variables", "endings", "scenes"] : ["scenes", "endings"];
  // A merged fix cannot delete items, so a wrong ending count needs a full replacement.
  const isWhole = pass === "skeleton" && problems.some((problem) => problem.code === "ending_count_mismatch");
  const part = [t("<исправленный элемент целиком>", "<whole corrected element>")];

  return joinSections([
    section(t("Исправь свой ответ", "Fix your answer"), [
      t("Проверка нашла проблемы (путь по ключам: что не так):", "The check found problems (key path: what is wrong):"),
      ...problems.map((problem) => `- [${problem.severity}] \`${problem.path}\`: ${problem.detail}`),
    ]),
    section(t("Что вернуть", "What to return"), [
      isWhole
        ? t(
            "- Каркас целиком: `masterNotes`, все переменные, все концовки и все сцены, а не только исправленные.",
            "- The complete skeleton: `masterNotes`, all variables, all endings and all scenes, not only the corrected ones.",
          )
        : pass === "skeleton"
        ? t(
            "- Только исправленные элементы: переменные и концовки по `key`, сцены по `sceneKey`, каждый элемент целиком. `masterNotes` - только если менялись.",
            "- Only corrected elements: variables and endings by `key`, scenes by `sceneKey`, each element in full. `masterNotes` only if changed.",
          )
        : t(
            "- Только исправленные элементы: сцены по `sceneKey`, концовки по `key`, каждый элемент целиком.",
            "- Only corrected elements: scenes by `sceneKey`, endings by `key`, each element in full.",
          ),
      isWhole
        ? t("- Ключи не переименовывай.", "- Do not rename keys.")
        : t("- Ключи не переименовывай; остальное не повторяй. Списки без исправлений не включай.", "- Do not rename keys; do not repeat the rest. Omit lists with no corrections."),
      t(
        `- Формат и языки те же: ${params.languages.join(", ")}.`,
        `- Same format and languages: ${params.languages.join(", ")}.`,
      ),
    ]),
    buildJsonRules(context),
    sampleBlock(context, {
      version: GENERATION_FORMAT_VERSION,
      pass,
      ...Object.fromEntries(lists.map((list) => [list, part])),
    }),
  ]);
}
