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

const LIST_PARTS = ["variables", "endings", "skillTags", "heroTags", "relations"];

/** Top-level parts the problems point at; anything else is a scene key. */
function partsToResend(problems: ImportProblem[]): string[] {
  const parts = problems.flatMap(({ path }) => {
    const [head, next] = path.split(".");
    if (!head) return [];
    return [next && LIST_PARTS.includes(head) ? `${head}.${next}` : head];
  });
  return [...new Set(parts)];
}

/** A merged fix cannot delete items, so these need a full replacement. */
function needsWholeSkeleton({ code, path }: ImportProblem): boolean {
  const isBrokenEntry = /^(heroTags|relations)\./.test(path) && ["unknown_hero_slot", "relation_invalid"].includes(code);
  return code.endsWith("_count_mismatch") || isBrokenEntry;
}

/** Sent into the same AI chat, so the game data and the format are already known there. */
export function buildFixPrompt(
  pass: GenerationPass,
  problems: ImportProblem[],
  params: GenerationParams,
  locale: GenerationLanguage = "ru",
): string {
  const context = createPromptContext(EMPTY_GAME, params, locale);
  const { t } = context;
  const isExtended = params.level === "EXTENDED";
  const diceLists = ["skillTags", "heroTags", ...(isExtended ? ["relations"] : [])];
  const lists = pass === "skeleton" ? ["variables", "endings", "scenes", ...diceLists] : ["scenes", "endings"];
  const isWhole = pass === "skeleton" && problems.some(needsWholeSkeleton);
  const resend = partsToResend(problems).join(", ");
  const part = [t("<исправленный элемент целиком>", "<whole corrected element>")];

  return joinSections([
    section(t("Исправь свой ответ", "Fix your answer"), [
      t("Проверка нашла проблемы (путь по ключам: что не так):", "The check found problems (key path: what is wrong):"),
      ...problems.map((problem) => `- [${problem.severity}] \`${problem.path}\`: ${problem.detail}`),
    ]),
    section(t("Что вернуть", "What to return"), [
      isWhole
        ? t(
            `- Каркас целиком: \`masterNotes\`, все переменные, все концовки, все сцены и списки ${diceLists.map((list) => `\`${list}\``).join(", ")}, а не только исправленные.`,
            `- The complete skeleton: \`masterNotes\`, all variables, all endings, all scenes and the lists ${diceLists.map((list) => `\`${list}\``).join(", ")}, not only the corrected ones.`,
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
      !isWhole && resend ? t(`- Пришли заново: ${resend}.`, `- Resend: ${resend}.`) : null,
      !isWhole && pass === "skeleton"
        ? t(
            "- Умения - по `key`, умения героев (`heroTags`) - по `role`, каждый элемент целиком.",
            "- Skills by `key`, hero skills (`heroTags`) by `role`, each element in full.",
          )
        : null,
      !isWhole && pass === "skeleton" && isExtended
        ? t("- Отношения - по паре ролей.", "- Relations by their pair of roles.")
        : null,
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
