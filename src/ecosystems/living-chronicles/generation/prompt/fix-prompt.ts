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
  skills: [],
};

/** Scene keys, or "endings.<key>", the problems point at. */
function partsToResend(problems: ImportProblem[]): string[] {
  const parts = problems.flatMap(({ path }) => {
    const [head, next] = path.split(".");
    if (!head) return [];
    return [next && head === "endings" ? `${head}.${next}` : head];
  });
  return [...new Set(parts)];
}

/**
 * Sent into the same AI chat, so the game data and the format are already known there.
 * A skeleton comes back whole, because a partial fix cannot delete items; texts are too long for that.
 */
export function buildFixPrompt(
  pass: GenerationPass,
  problems: ImportProblem[],
  params: GenerationParams,
  locale: GenerationLanguage = "ru",
): string {
  const context = createPromptContext(EMPTY_GAME, params, locale);
  const { t } = context;
  const isSkeleton = pass === "skeleton";
  const diceLists = ["skillTags", "heroTags", ...(params.level === "EXTENDED" ? ["relations"] : [])];
  const lists = isSkeleton ? ["variables", "endings", ...diceLists, "scenes"] : ["scenes", "endings"];
  const resend = partsToResend(problems).join(", ");
  const part = isSkeleton
    ? t("<все элементы: исправленные и прежние>", "<every element: corrected and unchanged>")
    : t("<исправленный элемент целиком>", "<whole corrected element>");

  return joinSections([
    section(t("Исправь свой ответ", "Fix your answer"), [
      t("Проверка нашла проблемы (путь по ключам: что не так):", "The check found problems (key path: what is wrong):"),
      ...problems.map((problem) => `- [${problem.severity}] \`${problem.path}\`: ${problem.detail}`),
    ]),
    section(t("Что вернуть", "What to return"), [
      ...(isSkeleton
        ? [
            t(
              "- Каркас целиком, новым полным JSON: `masterNotes`, все переменные, концовки, сцены и остальные списки, вместе с тем, что не менялось.",
              "- The complete skeleton as a new full JSON: `masterNotes`, all variables, endings, scenes and the other lists, including everything that did not change.",
            ),
            t(
              "- Этот ответ заменит прежний. Лишнее просто не включай; остальное не сокращай и не заменяй многоточием. Ключи не переименовывай.",
              "- This answer replaces the previous one. Simply leave out what must go; do not shorten the rest or replace it with an ellipsis. Do not rename keys.",
            ),
          ]
        : [
            t(
              "- Только исправленные элементы: сцены по `sceneKey`, концовки по `key`, каждый элемент целиком. Приложение само вставит их на место прежних.",
              "- Only corrected elements: scenes by `sceneKey`, endings by `key`, each element in full. The app puts them in place of the old ones.",
            ),
            t(
              "- Ключи не переименовывай; остальное не повторяй. Списки без исправлений не включай.",
              "- Do not rename keys; do not repeat the rest. Omit lists with no corrections.",
            ),
            resend ? t(`- Пришли заново: ${resend}.`, `- Resend: ${resend}.`) : null,
          ]),
      t(
        `- Формат и языки те же: ${params.languages.join(", ")}.`,
        `- Same format and languages: ${params.languages.join(", ")}.`,
      ),
    ]),
    buildJsonRules(context),
    sampleBlock(context, {
      version: GENERATION_FORMAT_VERSION,
      pass,
      ...(isSkeleton ? { masterNotes: t("<заметки ведущему об игре>", "<host notes about the game>") } : {}),
      ...Object.fromEntries(lists.map((list) => [list, [part]])),
    }),
  ]);
}
