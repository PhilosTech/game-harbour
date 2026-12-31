import {
  NATURAL_FAILURE,
  NATURAL_SUCCESS,
  SCALE_DIE_SIDES_BY_LEVEL,
  SKILL_DCS,
  SKILL_DIE_SIDES,
  STRENGTH_TRAIT_PREFIX,
} from "@/ecosystems/living-chronicles/game-state";
import { section, type PromptContext } from "./context";
import {
  DEFAULT_STRENGTH_BONUS,
  DEFAULT_TRAIT_MAX,
  DEFAULT_WEAKNESS_PENALTY,
  GROUP_TASKS_PER_SCENE,
  MAX_CHECKS_PER_SCENE,
  MAX_OUTCOMES_PER_SCENE,
  MAX_WAYS_PER_TASK,
} from "./limits";

export function buildMechanicsRules({ t, params, hasHeroes, gameData }: PromptContext): string {
  const scale = SCALE_DIE_SIDES_BY_LEVEL[params.level];
  const [easy, medium, hard, extreme] = SKILL_DCS;
  const hasSkill = hasHeroes || gameData.traits.length > 0;
  const isExtended = params.level === "EXTENDED";

  return section(t("Механика проверок", "Check mechanics"), [
    hasSkill
      ? t(
          `- SKILL: только d${SKILL_DIE_SIDES} + характеристика (0..+${DEFAULT_TRAIT_MAX}) против сложности. Натуральная ${NATURAL_SUCCESS} - всегда успех, натуральная ${NATURAL_FAILURE} - всегда провал.`,
          `- SKILL: only d${SKILL_DIE_SIDES} + trait (0..+${DEFAULT_TRAIT_MAX}) against a DC. A natural ${NATURAL_SUCCESS} always succeeds, a natural ${NATURAL_FAILURE} always fails.`,
        )
      : t("- Характеристик нет, поэтому проверки только в режиме SCALE.", "- There are no traits, so use SCALE checks only."),
    hasSkill
      ? t(
          `- Сложность только из набора: ${easy} (легко), ${medium} (обычно), ${hard} (трудно), ${extreme} (почти предел).`,
          `- DC only from this set: ${easy} (easy), ${medium} (normal), ${hard} (hard), ${extreme} (near the limit).`,
        )
      : null,
    hasSkill
      ? t(
          `- Сложность меняется по ходу истории: большинство проверок ${medium}, несколько ${easy}, 1-2 решающие за игру ${hard} или ${extreme}. О решающей проверке предупреди ведущего в заметках сцены.`,
          `- The DC varies along the story: most checks are ${medium}, several ${easy}, 1-2 decisive ones per game ${hard} or ${extreme}. Warn the host about a decisive check in the scene notes.`,
        )
      : null,
    hasHeroes && isExtended
      ? t(
          `- Сильная сторона роли (\`trait\`: \`${STRENGTH_TRAIT_PREFIX}<ключ роли>\`) даёт кубик d8 вместо плоского бонуса, слабость -${DEFAULT_WEAKNESS_PENALTY}.`,
          `- A role's strength (\`trait\`: \`${STRENGTH_TRAIT_PREFIX}<role key>\`) gives a d8 instead of a flat bonus, its weakness -${DEFAULT_WEAKNESS_PENALTY}.`,
        )
      : null,
    hasHeroes && !isExtended
      ? t(
          `- Сильная сторона роли даёт +${DEFAULT_STRENGTH_BONUS} (\`trait\`: \`${STRENGTH_TRAIT_PREFIX}<ключ роли>\`), слабость -${DEFAULT_WEAKNESS_PENALTY}.`,
          `- A role's strength gives +${DEFAULT_STRENGTH_BONUS} (\`trait\`: \`${STRENGTH_TRAIT_PREFIX}<role key>\`), its weakness -${DEFAULT_WEAKNESS_PENALTY}.`,
        )
      : null,
    t(
      `- SCALE: кубик d${scale} без бонусов, \`trait\` и \`dc\` - null, исход по диапазону.`,
      `- SCALE: a d${scale} with no bonuses, \`trait\` and \`dc\` are null, the outcome is picked by range.`,
    ),
    t(
      "- У каждой проверки своя группа исходов (`group`), уникальная в сцене.",
      "- Each check has its own outcome group (`group`), unique within the scene.",
    ),
    hasHeroes
      ? t(
          "- Слабость каждой роли хотя бы раз за игру реально мешает. Запиши в `masterNotes`, в какой сцене это происходит.",
          "- Each role's weakness must really get in the way at least once. Note in `masterNotes` in which scene it happens.",
        )
      : null,
  ]);
}

export function buildTaskRules({ t, params, hasHeroes }: PromptContext): string {
  return section(t("Задания: действие, бросок, последствие", "Tasks: action, roll, consequence"), [
    hasHeroes
      ? t(
          "- `tasks` сцены: одно именное задание на каждую роль в фокусе и не больше одного общего; в финальной сцене - только общее. У каждого свой `key`.",
          "- A scene's `tasks`: one named task per role in focus and at most one group task; the finale has only a group task. Each has its own `key`.",
        )
      : t(
          `- \`tasks\` сцены: ${GROUP_TASKS_PER_SCENE[params.level]} задания, в финальной сцене - одно. У каждого свой \`key\`.`,
          `- A scene's \`tasks\`: ${GROUP_TASKS_PER_SCENE[params.level]}, one in the finale. Each has its own \`key\`.`,
        ),
    t(
      "- Задание - конкретное действие, результат которого неизвестен заранее и важен для истории.",
      "- A task is a concrete action whose result is not known in advance and matters to the story.",
    ),
    t(
      "- Каждое задание чем-то решается. Либо броском: к нему относятся проверки с этим ключом в поле `task`. Либо решением группы без кубика: группа исходов с именем, равным ключу задания, `match`: null, минимум два варианта.",
      "- Every task is settled by something. Either by a roll: checks carry its key in their `task` field. Or by a group decision without dice: an outcome group named exactly as the task key, `match`: null, at least two options.",
    ),
    t(
      "- Решение без кубика - только общее задание и только там, где оно меняет игру. Именное задание всегда ведёт к броску.",
      "- A decision without dice is only for a group task and only where it changes the game. A named task always leads to a roll.",
    ),
    t(
      `- Проверки одного задания - это способы его выполнить, игрок выбирает один. У именного задания обычно 2 способа, не больше ${MAX_WAYS_PER_TASK}. Способы отличаются подходом, характеристикой и ценой: где-то легче бросок, но дороже провал, где-то наоборот. Ни один не лучше остальных.`,
      `- Checks of one task are ways to do it, and the player picks one. A named task usually has 2 ways, never more than ${MAX_WAYS_PER_TASK}. Ways differ in approach, trait and price: one is easier to roll but costlier to fail, another the opposite. None is simply better.`,
    ),
    t(
      `- В сцене не больше ${MAX_CHECKS_PER_SCENE} проверок и ${MAX_OUTCOMES_PER_SCENE} исходов: чем больше заданий, тем меньше способов у каждого.`,
      `- At most ${MAX_CHECKS_PER_SCENE} checks and ${MAX_OUTCOMES_PER_SCENE} outcomes per scene: the more tasks, the fewer ways each has.`,
    ),
    t(
      "- `label` проверки: способ в 2-6 словах, начинается с глагола. Его читает игрок, поэтому без чисел и подсказок об исходе.",
      "- A check's `label`: the way in 2-6 words, starting with a verb. Players read it, so no numbers and no hints about the outcome.",
    ),
    t(
      "- У каждого задания хотя бы один исход меняет переменную; успех и провал ведут к разному.",
      "- At least one outcome of every task changes a variable; success and failure lead to different things.",
    ),
    hasHeroes
      ? t(
          "- Один из способов именного задания опирается на сильную сторону или умение роли. Роли может не быть за столом, тогда задание берёт другой герой: оно должно остаться выполнимым, просто труднее.",
          "- One of the ways of a named task relies on the role's strength or skill. The role may be missing from the table, then another hero takes the task: it must stay possible, only harder.",
        )
      : null,
  ]);
}
