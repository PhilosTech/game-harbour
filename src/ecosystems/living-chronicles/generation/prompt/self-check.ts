import { section, type PromptContext } from "./context";
import { EPILOGUE_LENGTH, SCENE_TEXT_LENGTH } from "./limits";

const TITLE = ["Самопроверка перед ответом", "Self-check before answering"] as const;

export function buildSkeletonSelfCheck({ t, params, hasHeroes, hasRelations }: PromptContext): string {
  const isExtended = params.level === "EXTENDED";
  return section(t(...TITLE), [
    t(
      `- Количество точное: сцен - ${params.sceneCount}, концовок - ${params.endingCount}, переменных - ${params.variableCount}.`,
      `- Exactly ${params.sceneCount} scenes, ${params.endingCount} endings, ${params.variableCount} variables.`,
    ),
    t("- Каждая переменная меняется и используется; каждая концовка достижима.", "- Every variable is changed and used; every ending is reachable."),
    t(
      "- Мысленно сыграй партию со средним везением для каждого варианта последнего решения: выходит задуманная концовка, ресурс не кончается раньше финала.",
      "- Play an average-luck game in your head for each option of the last decision: the intended ending comes up and the resource does not run out before the finale.",
    ),
    t(
      "- Каждое задание ведёт к броску или решению; каждая проверка относится к заданию своей сцены; у каждого задания есть исход, меняющий переменную.",
      "- Every task leads to a roll or a decision; every check belongs to a task of its scene; every task has an outcome that changes a variable.",
    ),
    t("- У каждой проверки исходы покрывают все результаты.", "- Every check has outcomes covering all results."),
    t("- Всё, что в заметках названо «запомните» или «повлияет позже», выражено эффектом исхода.", "- Anything the notes call \"remember this\" or \"matters later\" is an outcome effect."),
    t("- Каждая сцена верна при любых исходах предыдущих.", "- Every scene stays true whatever happened before."),
    t("- Число кубиков меняется от проверки к проверке.", "- The number of dice varies between checks."),
    hasHeroes
      ? t(
          "- У каждой роли есть умения, у каждого умения есть хотя бы одна роль; все `requiredTag` есть в списке умений.",
          "- Every role has skills, every skill has at least one role; every `requiredTag` is in the skill list.",
        )
      : null,
    isExtended
      ? t(
          "- Строки каждой таблицы скрытого события покрывают 1-12 ровно один раз.",
          "- The rows of every hidden event table cover 1-12 exactly once.",
        )
      : null,
    hasRelations ? t("- У пары ролей не больше одного отношения.", "- A pair of roles has at most one relation.") : null,
    hasHeroes ? t("- Слабость каждой роли сработала хотя бы раз.", "- Each role's weakness comes into play at least once.") : null,
    t("- Использованы только ключи ролей и характеристик из «Данных игры».", "- Only role and trait keys from \"Game data\" are used."),
    t("- Логистика героев сходится.", "- The heroes' logistics add up."),
    t("- В игре нет имён, ролей, предметов и ситуаций из пояснений и образцов этого запроса.", "- No names, roles, objects or situations from this request's explanations or samples appear in the game."),
    t("- Ответ - один блок JSON, все скобки закрыты.", "- The answer is one JSON block with all brackets closed."),
  ]);
}

export function buildTextsSelfCheck({ t }: PromptContext): string {
  return section(t(...TITLE), [
    t("- Возвращены все запрошенные ключи и только они; ключи заданий и исходов совпадают с каркасом.", "- All requested keys and only those are returned; task and outcome keys match the skeleton."),
    t(
      `- Тексты сцен - ${SCENE_TEXT_LENGTH} символов, эпилоги - ${EPILOGUE_LENGTH}, для всех языков игры.`,
      `- Scene texts are ${SCENE_TEXT_LENGTH} characters, epilogues ${EPILOGUE_LENGTH}, in every game language.`,
    ),
    t("- Каждая сцена верна при любых исходах предыдущих.", "- Every scene stays true whatever happened before."),
    t(
      "- Каждый переход понятен на слух без названия исхода: ясно, что случилось, с кем и кто говорит.",
      "- Every transition is clear by ear without the outcome's label: what happened, to whom, and who speaks.",
    ),
    t("- В игре нет имён, ролей, предметов и ситуаций из пояснений и образцов этого запроса.", "- No names, roles, objects or situations from this request's explanations or samples appear in the game."),
    t("- Ответ - один блок JSON, все скобки закрыты.", "- The answer is one JSON block with all brackets closed."),
  ]);
}
