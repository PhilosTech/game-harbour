import { HELP_ON_TOP_BONUS, SKILL_DCS } from "@/ecosystems/living-chronicles/game-state";
import { section, type PromptContext } from "./context";
import { DEFAULT_WEAKNESS_PENALTY, MAX_SKILLS_PER_HERO, skillRange } from "./limits";

/** d20 alone against each DC, with the natural 1 / 20 rule. */
const BASE_CHANCES = [65, 45, 30, 15];

export function buildDiceRules({ t, params, hasHeroes }: PromptContext): string {
  const isExtended = params.level === "EXTENDED";
  const chances = SKILL_DCS.map((dc, index) => `DC ${dc} - ${BASE_CHANCES[index]}%`).join(", ");
  return section(t("Кубики-модификаторы", "Modifier dice"), [
    t(
      "- В проверке SKILL бросают от 1 до 3 кубиков: главный d20, не больше одного кубика бонуса и одного кубика помехи. Приложение подключает их само по полям каркаса.",
      "- A SKILL check rolls 1 to 3 dice: the main d20, at most one bonus die and at most one hindrance die. The app adds them itself from the skeleton fields.",
    ),
    t(
      "- Бонус d4 (в среднем +2,5): помогает другой герой или проверка профильная для роли бросающего, а её характеристика не его сильная сторона.",
      "- Bonus d4 (+2.5 on average): another hero helps, or the check is favoured for the roller's role and its trait is not their strength.",
    ),
    isExtended && hasHeroes
      ? t(
          "- Сильный бонус d8 (в среднем +4,5): проверка по сильной стороне бросающего или помощь напарника по связке. Заменяет d4.",
          "- Strong bonus d8 (+4.5 on average): the check uses the roller's strength, or a bond partner helps. It replaces the d4.",
        )
      : null,
    t(
      "- Помеха d6 вычитается (в среднем -3,5): опасная сцена или у героя нет нужного умения. Помеха сильнее помощи.",
      "- Hindrance d6 is subtracted (-3.5 on average): a hazardous scene, or the roller lacks the required skill. Hindrance outweighs help.",
    ),
    t(
      `- Бонусы не складываются: берётся лучший кубик, помощь сверх него даёт +${HELP_ON_TOP_BONUS}. Несколько помех - один d6.${hasHeroes ? ` Слабость -${DEFAULT_WEAKNESS_PENALTY} складывается с помехой.` : ""}`,
      `- Bonuses do not stack: the best die is used, help on top of it gives +${HELP_ON_TOP_BONUS}. Several hindrances give one d6.${hasHeroes ? ` The weakness -${DEFAULT_WEAKNESS_PENALTY} stacks with the hindrance.` : ""}`,
    ),
    t(
      `- Шанс успеха одного d20 без бонусов: ${chances}. Каждый +1 или -1 меняет его примерно на 5%. Выбирай сложность с учётом кубиков, которые подключит эта проверка.`,
      `- Success chance of a bare d20: ${chances}. Each +1 or -1 moves it by about 5%. Choose the DC with the dice this check will bring in mind.`,
    ),
    t(
      "- Число кубиков должно меняться от проверки к проверке: в игре есть проверки и на один, и на два, и на три кубика.",
      "- The number of dice must vary between checks: the game has checks with one, two and three dice.",
    ),
    t(
      "- `isHazardous`: true - помеха на всех проверках сцены. Таких сцен 1-3 за игру, остальные false.",
      "- `isHazardous`: true hinders every check in the scene. Mark 1-3 such scenes per game, the rest are false.",
    ),
    isExtended && !hasHeroes
      ? t(
          "- В игре появляются 1-2 шкалы d10 и 2-4 сцены со скрытым событием d12.",
          "- The game has 1-2 d10 scales and 2-4 scenes with a d12 hidden event.",
        )
      : null,
    isExtended && hasHeroes
      ? t(
          "- В игре появляются все шесть кубиков: d20, d4, d6, d8 (сильная сторона или связка), 1-2 шкалы d10 и 2-4 сцены со скрытым событием d12.",
          "- All six dice appear in the game: d20, d4, d6, d8 (a strength or a bond), 1-2 d10 scales and 2-4 scenes with a d12 hidden event.",
        )
      : null,
  ]);
}

export function buildSkillRules({ t, hasHeroes, gameData }: PromptContext): string | null {
  if (!hasHeroes) return null;
  const range = skillRange(gameData.heroes.length);
  const min = range.min;
  const max = Math.max(range.max, gameData.skills.length);
  return section(t("Умения героев", "Hero skills"), [
    t(
      `- \`skillTags\`: ${min}-${max} умений под эту игру. Умение говорит, может ли герой это делать.`,
      `- \`skillTags\`: ${min}-${max} skills for this game. A skill says whether a hero can do something.`,
    ),
    gameData.skills.length
      ? t(
          "- Умения из «Данных игры» уже есть в игре: используй их точные ключи и включи в `skillTags`, новые добавляй только при необходимости.",
          "- The skills in \"Game data\" already exist: reuse their exact keys and include them in `skillTags`, add new ones only when needed.",
        )
      : null,
    t(
      `- \`heroTags\`: у каждой роли 1-${MAX_SKILLS_PER_HERO} умения, у каждого умения хотя бы одна роль. Роли и умения - по точным ключам.`,
      `- \`heroTags\`: each role has 1-${MAX_SKILLS_PER_HERO} skills, each skill has at least one role. Refer to roles and skills by their exact keys.`,
    ),
    t(
      "- `requiredTag`: ключ умения у проверок SKILL, где профессия очевидно важна, иначе null.",
      "- `requiredTag`: a skill key on SKILL checks where expertise clearly matters, otherwise null.",
    ),
    t(
      "- `favoredRole`: ключ роли, для которой проверка профильная, но идёт не по её сильной стороне; 1-3 такие проверки за игру, для разных ролей, иначе null.",
      "- `favoredRole`: the key of a role the check suits although it does not use their strength; 1-3 such checks per game, for different roles, otherwise null.",
    ),
  ]);
}

export function buildHiddenEventRules({ t, params }: PromptContext): string | null {
  if (params.level !== "EXTENDED") return null;
  return section(t("Скрытое событие (d12)", "Hidden event (d12)"), [
    t(
      "- `hiddenTable` сцены: ведущий тайно бросает d12, и мир ведёт себя по-разному. В сценах без события поле не нужно.",
      "- A scene's `hiddenTable`: the host secretly rolls a d12 and the world behaves differently. Omit the field in scenes without one.",
    ),
    t(
      "- Несколько строк с диапазонами `min`-`max`, вместе покрывающих 1-12 без пропусков и пересечений.",
      "- A few rows with `min`-`max` ranges that together cover 1-12 with no gaps or overlaps.",
    ),
    t(
      "- Строка меняет обстановку, а не концовку: `effects` пуст или один эффект `add` со значением 1 или -1 на счётчик.",
      "- A row changes the circumstances, not the ending: `effects` is empty or holds one `add` of 1 or -1 on a counter.",
    ),
    t("- Тексты строк читает только ведущий.", "- Only the host reads the row texts."),
  ]);
}

export function buildRelationRules({ t, gameData, hasRelations }: PromptContext): string | null {
  if (!hasRelations) return null;
  return section(t("Отношения героев", "Hero relations"), [
    gameData.heroes.length === 2
      ? t(
          "- `relations`: одна запись для единственной пары ролей: CONFLICT (не могут помогать друг другу) или BOND (помощь даёт d8).",
          "- `relations`: one entry for the only pair of roles: CONFLICT (they cannot help each other) or BOND (their help gives a d8).",
        )
      : t(
          "- `relations`: 1-2 пары CONFLICT (не могут помогать друг другу) и 0-1 пара BOND (помощь даёт d8).",
          "- `relations`: 1-2 CONFLICT pairs (they cannot help each other) and 0-1 BOND pair (their help gives a d8).",
        ),
    t(
      "- `roleA` и `roleB` - разные роли, на пару одно отношение.",
      "- `roleA` and `roleB` are different roles, one relation per pair.",
    ),
    t(
      "- `note`: одна фраза с понятной причиной из сеттинга; игроки видят свои отношения.",
      "- `note`: one sentence with a clear reason from the setting; players see their own relations.",
    ),
  ]);
}
