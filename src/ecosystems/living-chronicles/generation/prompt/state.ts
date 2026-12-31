import { section, type PromptContext } from "./context";
import { DECISION_GROUP } from "./limits";

export function buildStateRules({ t, params }: PromptContext): string {
  return section(t("Состояние игры (переменные)", "Game state (variables)"), [
    t(`- Придумай ровно ${params.variableCount} переменных под сюжет этой игры.`, `- Invent exactly ${params.variableCount} variables for this game's story.`),
    t(
      "- Виды: COUNTER (число с `min`, `max`, `initial`), FLAG (да/нет), CHOICE (один вариант из `options`, `initial` - ключ варианта).",
      "- Kinds: COUNTER (a number with `min`, `max`, `initial`), FLAG (yes/no), CHOICE (one of `options`, `initial` is an option key).",
    ),
    t(
      "- Ключ - латиница в нижнем регистре (snake_case). `visibleToPlayers` - видят ли игроки значение.",
      "- Keys are lowercase latin snake_case. `visibleToPlayers` says whether players see the value.",
    ),
    params.level === "EXTENDED"
      ? t("- Часть переменных сделай скрытыми от игроков.", "- Keep some of the variables hidden from players.")
      : null,
    t(
      "- Каждая переменная меняется хотя бы одним исходом и используется хотя бы в одном условии концовки.",
      "- Every variable is changed by at least one outcome and used by at least one ending condition.",
    ),
    t(
      "- То, что убывает по ходу игры, - счётчик с явными минусами в исходах. Достижение предела не заканчивает игру, а влияет только на концовки.",
      "- Anything that runs out is a counter with explicit negative effects. Hitting a limit does not end the game; it only affects endings.",
    ),
  ]);
}

export function buildOutcomeRules({ t }: PromptContext): string {
  return section(t("Исходы", "Outcomes"), [
    t(
      "- У каждой проверки - исходы на каждый результат. SKILL: success и failure. SCALE: диапазоны, покрывающие все грани кубика без пересечений и пропусков.",
      "- Each check has an outcome for every result. SKILL: success and failure. SCALE: ranges that cover every face of the die with no overlaps or gaps.",
    ),
    t(
      `- Где группа принимает решение - группа исходов \`${DECISION_GROUP}\` с вариантами решения, \`match\`: null.`,
      `- Where the group makes a decision, add a \`${DECISION_GROUP}\` outcome group with the options, \`match\`: null.`,
    ),
    t(
      "- У исхода: `key` (латиница, уникален в сцене), короткая подпись кнопки, эффекты. Эффект `add` - только для COUNTER (ненулевое целое), `set` - для любого вида.",
      "- An outcome has a `key` (latin, unique within the scene), a short button label and effects. `add` works only on COUNTER (non-zero integer), `set` on any kind.",
    ),
    t(
      "- В каждой группе, кроме финальной сцены, хотя бы один исход меняет переменную.",
      "- In every group outside the final scene at least one outcome changes a variable.",
    ),
    t(
      "- В каждой из двух последних сцен хотя бы одна не ролевая группа (проверка с `role`: null или группа решения) меняет переменную, от которой зависят концовки.",
      "- In each of the last two scenes at least one non-role group (a check with `role`: null or a decision group) changes a variable the endings depend on.",
    ),
  ]);
}
