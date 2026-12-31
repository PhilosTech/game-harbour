import { section, type PromptContext } from "./context";

export function buildEndingRules({ t, params }: PromptContext): string {
  return section(t("Концовки", "Endings"), [
    t(
      `- Ровно ${params.endingCount} концовок, включая запасную. Концовка общая на всю группу.`,
      `- Exactly ${params.endingCount} endings, including the fallback. An ending is shared by the whole group.`,
    ),
    t(
      "- Условия - только на переменные и только через «И». Операции: eq, neq; для счётчиков также gte, lte, gt, lt.",
      "- Conditions use variables only, combined with AND. Operators: eq, neq; counters also allow gte, lte, gt, lt.",
    ),
    t("- `priority`: меньшее число выигрывает.", "- `priority`: the lower number wins."),
    t(
      "- Ровно одна запасная (`isFallback`: true) без условий: срабатывает, если не выполнена ни одна другая.",
      "- Exactly one fallback (`isFallback`: true) with no conditions: it applies when no other ending matches.",
    ),
    t(
      "- Каждая концовка достижима: нужные значения набираются исходами не ролевых групп.",
      "- Every ending is reachable: the required values can be obtained through outcomes of non-role groups.",
    ),
    t("- Эпилоги в каркасе не пиши.", "- Do not write epilogues in the skeleton."),
  ]);
}
