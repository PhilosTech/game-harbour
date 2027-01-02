import type { FocusHeroes } from "@/ecosystems/living-chronicles/types/game-state-dto";
import { isEveryoneBusy, maxFocusHeroes } from "../focus";
import { section, type PromptContext } from "./context";

function focusLabel({ t, gameData }: PromptContext, focus: FocusHeroes): string {
  switch (focus) {
    case "AUTO": {
      const max = maxFocusHeroes(focus, gameData.heroes.length);
      return t(
        `от 1 до ${max}, по смыслу сцены: только те, кому в ней есть что делать. Число меняется от сцены к сцене, это не норма, которую надо заполнить`,
        `1 to ${max}, as the scene calls for: only those with something real to do in it. The number varies from scene to scene; it is not a quota to fill`,
      );
    }
    case "ONE":
      return t("одна роль", "one role");
    case "FEW":
      if (gameData.heroes.length < 3) return t(`не больше ${gameData.heroes.length}`, `at most ${gameData.heroes.length}`);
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
    t("- Первая сцена - вступление типа STORY, последняя - финальная STORY: в ней нет бросков, только последнее решение группы.", "- The first scene is a STORY opening, the last is a STORY finale: no rolls, only the group's last decision."),
    t("- Типы сцен: STORY (главное - сюжет) и CHECK (главное - испытание). Задания есть в каждой сцене.", "- Scene types: STORY (led by the story) and CHECK (led by a trial). Every scene has tasks."),
    t(
      "- `title` сцены: 2-5 слов о месте или событии, без номера и точки. Его видит только ведущий и по нему узнаёт сцену в списке.",
      "- Scene `title`: 2-5 words about the place or the event, with no number or full stop. Only the host sees it, to recognise the scene in the list.",
    ),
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
            `- Героев в фокусе сцены: ${focusLabel(context, params.focusHeroes)}. Их ключи - в \`focusRoles\`; каждый из них получает именное задание (\`role\`), остальные - нет. Общее задание (\`role\`: null) - только если его требует сцена.`,
            `- Heroes in focus per scene: ${focusLabel(context, params.focusHeroes)}. Put their keys in \`focusRoles\`; each gets a named task (\`role\`), the others do not. Add a group task (\`role\`: null) only if the scene calls for it.`,
          ),
          isEveryoneBusy(params.focusHeroes)
            ? t(
                "- Ни одна роль не остаётся без именного задания две сцены подряд. Если при таком фокусе это невозможно, чередуй роли равномерно.",
                "- No role goes without a named task two scenes in a row. If this focus size makes that impossible, rotate roles evenly.",
              )
            : t(
                "- За игру каждая роль получает хотя бы одно именное задание, нагрузка ролей примерно равная. Пропускать сцены нормально: не придумывай задание, только чтобы занять роль.",
                "- Over the game every role gets at least one named task, with a roughly even load. Sitting scenes out is fine: never invent a task just to keep a role busy.",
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
