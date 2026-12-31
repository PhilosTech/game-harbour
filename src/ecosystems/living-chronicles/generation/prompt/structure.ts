import type { FocusHeroes } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { section, type PromptContext } from "./context";

function focusLabel({ t }: PromptContext, focus: FocusHeroes): string {
  switch (focus) {
    case "ONE":
      return t("одна роль", "one role");
    case "FEW":
      return t("2-3 роли", "2-3 roles");
    case "MOST":
      return t("большинство ролей", "most roles");
    case "ALL":
      return t("все роли", "all roles");
  }
}

export function buildStructureRules({ t, params }: PromptContext): string {
  const { sceneCount, durationMinutes } = params;
  const perScene = Math.round(durationMinutes / sceneCount);
  return section(t("Структура партии", "Session structure"), [
    t(
      `- Сцен: ровно ${sceneCount}, около ${durationMinutes} минут (около ${perScene} минут на сцену), три акта.`,
      `- Exactly ${sceneCount} scenes, about ${durationMinutes} minutes (about ${perScene} per scene), three acts.`,
    ),
    t("- Первая сцена - вступление типа STORY, последняя - финальная STORY без проверок.", "- The first scene is a STORY opening, the last is a STORY finale without checks."),
    t("- Типы сцен: STORY (сюжет) и CHECK (бросок кубика).", "- Scene types: STORY (narrative) and CHECK (dice roll)."),
    t(
      "- Сцены линейны: текст каждой сцены верен при любом исходе любой предыдущей. Всё, что зависит от исхода, - только в тексте перехода этого исхода.",
      "- Scenes are linear: each scene text stays true whatever happened before. Anything that depends on an outcome goes only into that outcome's transition text.",
    ),
  ]);
}

export function buildFocusRules(context: PromptContext): string {
  const { t, params, hasHeroes } = context;
  return section(
    t("Задания и фокус", "Tasks and focus"),
    hasHeroes
      ? [
          t(
            `- Героев в фокусе сцены: ${focusLabel(context, params.focusHeroes)}. Их ключи - в \`focusRoles\`; каждый из них получает именное задание, плюс по желанию одно общее задание группы.`,
            `- Heroes in focus per scene: ${focusLabel(context, params.focusHeroes)}. Put their keys in \`focusRoles\`; each gets a named task, plus optionally one group task.`,
          ),
          t(
            "- Ни одна роль не остаётся без именного задания две сцены подряд. Если при таком фокусе это невозможно, чередуй роли равномерно.",
            "- No role goes without a named task two scenes in a row. If this focus size makes that impossible, rotate roles evenly.",
          ),
        ]
      : [
          t(
            "- Ролей нет: `focusRoles` - пустой список, задания общие (`role`: null), без фиксированных имён героев. Игра должна работать при любом составе группы.",
            "- There are no roles: `focusRoles` is empty, tasks are for the group (`role`: null), with no fixed hero names. The game must work with any group size.",
          ),
        ],
  );
}
