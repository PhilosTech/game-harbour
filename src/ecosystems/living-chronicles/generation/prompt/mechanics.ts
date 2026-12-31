import {
  NATURAL_FAILURE,
  NATURAL_SUCCESS,
  SCALE_DIE_SIDES_BY_LEVEL,
  SKILL_DCS,
  SKILL_DIE_SIDES,
  STRENGTH_TRAIT_PREFIX,
} from "@/ecosystems/living-chronicles/game-state";
import { section, type PromptContext } from "./context";
import { CHECKS_PER_GAME, DEFAULT_STRENGTH_BONUS, DEFAULT_TRAIT_MAX, DEFAULT_WEAKNESS_PENALTY } from "./limits";

export function buildMechanicsRules({ t, params, hasHeroes, gameData }: PromptContext): string {
  const scale = SCALE_DIE_SIDES_BY_LEVEL[params.level];
  const [easy, medium, hard, extreme] = SKILL_DCS;
  const checks = CHECKS_PER_GAME[params.level];
  const hasSkill = hasHeroes || gameData.traits.length > 0;
  const isExtended = params.level === "EXTENDED";

  return section(t("Механика проверок", "Check mechanics"), [
    t(`- Проверок за игру: ${checks}.`, `- Checks per game: ${checks}.`),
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
      "- У каждой проверки своя группа исходов (`group`); в сцене может быть несколько проверок.",
      "- Each check has its own outcome group (`group`); a scene may have several checks.",
    ),
    hasHeroes
      ? t(
          "- Если бросает каждый герой в фокусе - по проверке на роль с полем `role`. Иначе `role`: null, кто бросает, решает ведущий.",
          "- If every hero in focus rolls, add one check per role with `role` set. Otherwise `role` is null and the host picks the roller.",
        )
      : t("- `role` всегда null.", "- `role` is always null."),
    hasHeroes
      ? t(
          "- В проверке по сильной стороне без поля `role` бросает владелец этой стороны.",
          "- A check on a strength with no `role` is rolled by the owner of that strength.",
        )
      : null,
    t(
      "- Бросок ставь только там, где исход меняет переменные или текст перехода.",
      "- Add a roll only where the outcome changes variables or the transition text.",
    ),
    hasHeroes
      ? t(
          "- Слабость каждой роли хотя бы раз за игру реально мешает. Запиши в `masterNotes`, в какой сцене это происходит.",
          "- Each role's weakness must really get in the way at least once. Note in `masterNotes` in which scene it happens.",
        )
      : null,
  ]);
}
