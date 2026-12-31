import { section, type PromptContext } from "./context";

/** What the skeleton or the texts must prepare for the add-ons; their own content is requested later. */
export function buildAddOnHints({ t, gameData, hasHeroes }: PromptContext, pass: "skeleton" | "texts"): string | null {
  const has = (addOn: NonNullable<typeof gameData.addOns>[number]) => gameData.addOns?.includes(addOn) ?? false;
  const isSkeleton = pass === "skeleton";
  const lines = [
    has("BRANCHES") && isSkeleton
      ? t(
          "- Развилка: одно решение или исход в середине игры меняет переменную, от которой зависит, какая из двух следующих подряд сцен состоится. Состоится ровно одна. Обе входят в общее число сцен, равноценны по пользе и по числу заданий; в `summary` каждой скажи, при каком условии она открывается. Концовки достижимы на любом пути.",
          "- Branch: one mid-game decision or outcome changes a variable that settles which of the next two consecutive scenes is played. Exactly one of them is. Both count towards the number of scenes and are equal in value and number of tasks; the `summary` of each says when it opens. The endings are reachable on either path.",
        )
      : null,
    has("BRANCHES") && !isSkeleton
      ? t(
          "- В каркасе есть две сцены подряд, из которых состоится только одна. Вторая не упоминает события первой, а все следующие тексты верны для любой из них.",
          "- The skeleton has two consecutive scenes of which only one is played. The second does not mention the events of the first, and all later texts hold for either.",
        )
      : null,
    has("PAIR_TASKS") && isSkeleton && hasHeroes
      ? t(
          "- Парные задания: в 1-2 сценах два именных задания разных ролей происходят в один и тот же момент. У каждого своя проверка, исход одного не зависит от исхода другого.",
          "- Paired tasks: in 1-2 scenes two named tasks of different roles happen at the same moment. Each has its own check, and neither outcome depends on the other.",
        )
      : null,
    has("COSTLY_SUCCESS") && isSkeleton
      ? t(
          "- Успех с ценой: ведущий может превратить почти удавшийся бросок в успех за шаг счётчика. Поэтому хотя бы один счётчик заметно ухудшают именно провалы.",
          "- Success at a cost: the host may turn a near miss into a success for one step of a counter. So at least one counter is clearly worsened by failures.",
        )
      : null,
    has("ITEMS") && isSkeleton
      ? t(
          "- Находки: в первых двух третях игры есть 2-3 задания с проверкой SKILL, успех в которых даёт группе полезную вещь.",
          "- Items: in the first two thirds of the game there are 2-3 tasks with a SKILL check whose success gives the group a useful thing.",
        )
      : null,
  ].filter(Boolean);
  return lines.length > 0 ? section(t("Дополнения этой игры", "Add-ons of this game"), lines) : null;
}
