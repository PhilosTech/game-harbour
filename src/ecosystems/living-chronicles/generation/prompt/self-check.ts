import { section, type PromptContext } from "./context";
import { EPILOGUE_LENGTH, SCENE_TEXT_LENGTH } from "./limits";

const TITLE = ["Самопроверка перед ответом", "Self-check before answering"] as const;

export function buildSkeletonSelfCheck({ t, params, hasHeroes }: PromptContext): string {
  return section(t(...TITLE), [
    t(
      `- Ровно ${params.sceneCount} сцен, ${params.endingCount} концовок, ${params.variableCount} переменных.`,
      `- Exactly ${params.sceneCount} scenes, ${params.endingCount} endings, ${params.variableCount} variables.`,
    ),
    t("- Каждая переменная меняется и используется; каждая концовка достижима.", "- Every variable is changed and used; every ending is reachable."),
    t("- У каждой проверки исходы покрывают все результаты.", "- Every check has outcomes covering all results."),
    t("- Всё, что в заметках названо «запомните» или «повлияет позже», выражено эффектом исхода.", "- Anything the notes call \"remember this\" or \"matters later\" is an outcome effect."),
    t("- Каждая сцена верна при любых исходах предыдущих.", "- Every scene stays true whatever happened before."),
    hasHeroes ? t("- Слабость каждой роли сработала хотя бы раз.", "- Each role's weakness comes into play at least once.") : null,
    t("- Использованы только ключи ролей и характеристик из «Данных игры».", "- Only role and trait keys from \"Game data\" are used."),
    t("- Логистика героев сходится.", "- The heroes' logistics add up."),
    t("- В игре нет имён, ролей, предметов и ситуаций из пояснений и образцов этого запроса.", "- No names, roles, objects or situations from this request's explanations or samples appear in the game."),
    t("- Ответ - один блок JSON, все скобки закрыты.", "- The answer is one JSON block with all brackets closed."),
  ]);
}

export function buildTextsSelfCheck({ t }: PromptContext): string {
  return section(t(...TITLE), [
    t("- Возвращены все запрошенные ключи и только они; ключи исходов совпадают с каркасом.", "- All requested keys and only those are returned; outcome keys match the skeleton."),
    t(
      `- Тексты сцен - ${SCENE_TEXT_LENGTH} символов, эпилоги - ${EPILOGUE_LENGTH}, для всех языков игры.`,
      `- Scene texts are ${SCENE_TEXT_LENGTH} characters, epilogues ${EPILOGUE_LENGTH}, in every game language.`,
    ),
    t("- Каждая сцена верна при любых исходах предыдущих.", "- Every scene stays true whatever happened before."),
    t("- В игре нет имён, ролей, предметов и ситуаций из пояснений и образцов этого запроса.", "- No names, roles, objects or situations from this request's explanations or samples appear in the game."),
    t("- Ответ - один блок JSON, все скобки закрыты.", "- The answer is one JSON block with all brackets closed."),
  ]);
}
