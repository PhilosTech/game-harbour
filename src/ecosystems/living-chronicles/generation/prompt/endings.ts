import { section, type PromptContext } from "./context";

export function buildEndingRules({ t, params }: PromptContext): string {
  return section(t("Концовки", "Endings"), [
    t(
      `- Количество концовок: ровно ${params.endingCount}, включая запасную. Концовка общая на всю группу.`,
      `- Exactly ${params.endingCount} endings, including the fallback. An ending is shared by the whole group.`,
    ),
    t(
      "- Условия - только на переменные и только через «И». Операции: eq, neq; для счётчиков также gte, lte, gt, lt.",
      "- Conditions use variables only, combined with AND. Operators: eq, neq; counters also allow gte, lte, gt, lt.",
    ),
    t(
      "- Если ведущий описал условия концовки сложнее (через «или», через поступок без переменной), оставь главное условие, а остальное вырази эффектами исходов.",
      "- If the host describes an ending with more complex conditions (an \"or\", a deed no variable tracks), keep the main condition and express the rest through outcome effects.",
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
    t(
      "- Последнее решение группы - главное условие концовок: разные варианты ведут к разным концовкам, а прошлые броски меняют цену или срывают план примерно в трети партий.",
      "- The group's last decision is the main ending condition: different options lead to different endings, while earlier rolls change the price or ruin the plan in about a third of games.",
    ),
    t(
      "- Концовка не противоречит решению группы. Запасная подходит к любому решению: это история о том, что план сорвался.",
      "- An ending never contradicts the group's decision. The fallback fits any decision: it is the story of a plan that fell through.",
    ),
    t("- Эпилоги в каркасе не пиши.", "- Do not write epilogues in the skeleton."),
  ]);
}
