import { MAX_ECHOES_PER_SCENE, type AddOnStory } from "@/ecosystems/living-chronicles/add-ons/check";
import type { ContentAddOn } from "@/ecosystems/living-chronicles/add-ons/content";
import { ITEM_DC_BONUS, TWIST_DC_SHIFT } from "@/session-engine/room-add-ons";
import type { GenerationGameData, GenerationLanguage, GenerationParams, ImportProblem } from "../types";
import { createPromptContext, joinSections, LANGUAGE_SUFFIX, section, type PromptContext } from "./context";
import { buildDataBlock } from "./data-block";
import { buildIntro } from "./intro";
import { buildJsonRules, sampleBlock } from "./json-rules";
import { buildContentLimits } from "./story";

const IRRELEVANT_KEYS = ["id", "visibleToPlayers", "leaningRu", "leaningEn"];

function dumpStory({ params }: PromptContext, story: AddOnStory): string {
  const roleOf = (slotId: string | null) => story.heroes.find((hero) => hero.id === slotId)?.key ?? null;
  const unused = Object.entries(LANGUAGE_SUFFIX).flatMap(([language, suffix]) =>
    params.languages.some((used) => used === language) ? [] : [suffix],
  );
  const dump = {
    variables: story.variables,
    endings: story.endings,
    scenes: story.scenes.map((scene) => ({
      sceneKey: scene.sceneKey,
      contentRu: scene.contentRu,
      contentEn: scene.contentEn,
      hostOnlyNotes: scene.hostOnlyNotes,
      tasks: scene.tasks.map(({ key, textRu, textEn, heroSlotId }) => ({ key, role: roleOf(heroSlotId), textRu, textEn })),
      checks: scene.checks.map(({ group, taskKey, mode, labelRu, labelEn }) => ({ group, task: taskKey, mode, labelRu, labelEn })),
      outcomes: scene.outcomes,
    })),
  };
  const json = JSON.stringify(dump, (key, value: unknown) => 
    IRRELEVANT_KEYS.includes(key) || unused.some((suffix) => key.endsWith(suffix)) ? undefined : value,
  );
  return ["```json", json, "```"].join("\n");
}

function buildRules({ t }: PromptContext, addOn: ContentAddOn): string {
  const rules: Record<ContentAddOn, [title: string, lines: string[]]> = {
    ECHOES: [
      t("Отклики (`scenes[].echoes`)", "Echoes (`scenes[].echoes`)"),
      [
        t(
          `- Абзац, который добавляется в конец текста сцены, если к её началу выполнены все \`conditions\`. Не больше ${MAX_ECHOES_PER_SCENE} на сцену, всего 4-8 на игру, начиная со второй сцены.`,
          `- A paragraph added to the end of the scene text when all \`conditions\` hold at its start. At most ${MAX_ECHOES_PER_SCENE} per scene, 4-8 per game, from the second scene on.`,
        ),
        t(
          "- 1-3 предложения: видимое следствие того, что группа сделала раньше. Не меняет задания сцены и не спорит с её текстом. Число и название переменной не упоминай.",
          "- 1-3 sentences: a visible consequence of what the group did earlier. It does not change the scene's tasks or contradict its text. Do not mention the number or the name of the variable.",
        ),
      ],
    ],
    TWIST: [
      t("Поворот (`scenes[].twist`)", "Twist (`scenes[].twist`)"),
      [
        t(
          "- Ровно один на игру, в одной из средних сцен; в остальных сценах поля нет. Событие, которое меняет положение дел и остаётся в силе до конца игры.",
          "- Exactly one per game, in one of the middle scenes; other scenes omit the field. An event that changes the situation and stays in force until the end.",
        ),
        t(
          `- Текст для чтения вслух, 2-5 предложений. Следующие сцены остаются верными без правок. \`harderTrait\` и \`easierTrait\` - ключи общих характеристик: проверки по первой станут труднее на ${TWIST_DC_SHIFT}, по второй легче на ${TWIST_DC_SHIFT}. \`effects\` - не больше двух; менять можно на 1.`,
          `- Text to read aloud, 2-5 sentences. The later scenes stay true unchanged. \`harderTrait\` and \`easierTrait\` are shared trait keys: checks on the first get harder by ${TWIST_DC_SHIFT}, on the second easier by ${TWIST_DC_SHIFT}. At most two \`effects\`, each changing by 1.`,
        ),
      ],
    ],
    PAIR_TASKS: [
      t("Парные задания (`scenes[].pair`)", "Paired tasks (`scenes[].pair`)"),
      [
        t(
          "- Два ключа заданий одной сцены, которые по смыслу происходят в один момент. Задания именные, разных ролей, у обоих есть проверка. Не больше двух пар на игру; если подходящих заданий нет, поле не добавляй.",
          "- Two task keys of one scene that happen at the same moment in the story. The tasks belong to different roles and both have a check. At most two pairs per game; if no tasks fit, omit the field.",
        ),
      ],
    ],
    BRANCHES: [
      t("Развилка (`scenes[].onlyIf`)", "Branch (`scenes[].onlyIf`)"),
      [
        t(
          "- Условия у двух сцен, идущих подряд и написанных как альтернативы: при любых значениях переменных открывается ровно одна из них. Остальным сценам поле не нужно.",
          "- Conditions on two consecutive scenes written as alternatives: for any variable values exactly one of them opens. Other scenes omit the field.",
        ),
        t(
          "- Если в игре нет двух таких сцен, поле не добавляй нигде: пропуск обычной сцены сломает историю.",
          "- If the game has no two such scenes, omit the field everywhere: skipping an ordinary scene breaks the story.",
        ),
      ],
    ],
    PERSONAL_GOALS: [
      t("Личные цели (`goals`)", "Personal goals (`goals`)"),
      [
        t(
          "- Одна на каждую роль: чего герой хочет для себя, до 160 символов. Цель видит только сам игрок, в финале ведущий показывает, сбылась ли она. Сбывается при выполнении всех `conditions`.",
          "- One for every role: what the hero wants for themselves, up to 160 characters. Only that player sees it; in the finale the host reveals whether it came true. It does when all `conditions` hold.",
        ),
        t(
          "- Цель растёт из роли и достижима через дела группы. Она не требует вредить другим героям и не раскрывает тайн. Цели разных ролей не исключают друг друга все сразу, но сбываются при разных условиях и не только при хорошей концовке.",
          "- The goal grows out of the role and is reachable through what the group does. It needs no harm to other heroes and gives away no secrets. The goals come true under different conditions, not only with a good ending.",
        ),
      ],
    ],
    ITEMS: [
      t("Находки (`items`)", "Items (`items`)"),
      [
        t(
          `- 2-4 вещи на игру. Группа получает вещь при успехе задания \`taskKey\` в сцене \`sceneKey\` и один раз может облегчить ею любой более поздний бросок на ${ITEM_DC_BONUS}.`,
          `- 2-4 things per game. The group gets one when the task \`taskKey\` of the scene \`sceneKey\` succeeds and can use it once to make any later roll easier by ${ITEM_DC_BONUS}.`,
        ),
        t(
          "- У задания есть проверка SKILL, и находка вытекает из его успеха. Не из последней сцены. Название - 1-4 слова; вещь пригодится в разных делах.",
          "- The task has a SKILL check and the item follows from its success. Not from the last scene. The name is 1-4 words; the thing is of use in various situations.",
        ),
      ],
    ],
  };
  const [title, lines] = rules[addOn];
  return section(title, lines);
}

function buildSample({ t, fields }: PromptContext, addOns: ContentAddOn[]) {
  const texts = (base: string) => Object.fromEntries(fields(base).map((field) => [field, t("<текст>", "<text>")]));
  const conditions = [
    { variableKey: t("<ключ переменной>", "<variable key>"), op: "eq | neq | gte | lte | gt | lt", value: t("<значение>", "<value>") },
  ];
  const has = (addOn: ContentAddOn) => addOns.includes(addOn);
  const taskKey = t("<ключ задания>", "<task key>");
  const sceneKey = t("<ключ сцены>", "<scene key>");
  const trait = t("<ключ характеристики или null>", "<trait key or null>");
  const scene = {
    ...(has("ECHOES") ? { echoes: [{ conditions, ...texts("text") }] } : {}),
    ...(has("TWIST")
      ? {
          twist: {
            ...texts("text"),
            effects: [{ variableKey: t("<ключ переменной>", "<variable key>"), op: "add | set", value: t("<значение>", "<value>") }],
            harderTrait: trait,
            easierTrait: trait,
          },
        }
      : {}),
    ...(has("PAIR_TASKS") ? { pair: [taskKey, taskKey] } : {}),
    ...(has("BRANCHES") ? { onlyIf: conditions } : {}),
  };
  return {
    ...(has("PERSONAL_GOALS") ? { goals: [{ role: t("<ключ роли>", "<role key>"), ...texts("text"), conditions }] } : {}),
    ...(has("ITEMS")
      ? { items: [{ key: t("<новый ключ>", "<new key>"), ...texts("label"), sceneKey, taskKey }] }
      : {}),
    ...(Object.keys(scene).length > 0 ? { scenes: [{ sceneKey, ...scene }] } : {}),
  };
}

/** Pass C: content of the add-ons for a game that is already saved. */
export function buildAddOnsPrompt(
  gameData: GenerationGameData,
  params: GenerationParams,
  story: AddOnStory,
  addOns: ContentAddOn[],
  locale: GenerationLanguage = "ru",
): string {
  const context = createPromptContext(gameData, { ...params, languages: story.languages }, locale);
  const { t } = context;
  return joinSections([
    buildIntro(context),
    section(t("Задача: дополнения к готовой игре", "Task: add-ons for a finished game"), [
      t(
        "Игра уже написана. Её тексты, задания, исходы и концовки не меняй и не пересказывай: верни только дополнения, описанные ниже.",
        "The game is already written. Do not change or retell its texts, tasks, outcomes and endings: return only the add-ons described below.",
      ),
      t(
        "- Используй только ключи из этой игры. Условия и эффекты подходят виду переменной и её пределам; все `conditions` списка должны выполняться сразу.",
        "- Use only keys from this game. Conditions and effects fit the variable's kind and range; all `conditions` of a list must hold at once.",
      ),
      t(
        "- Тексты - живая речь в тоне игры, без новых важных персонажей и без подсказок, как выиграть.",
        "- The texts are natural speech in the game's tone, with no new important characters and no hints on how to win.",
      ),
    ]),
    buildDataBlock(context),
    [`## ${t("Готовая игра", "The finished game")}`, dumpStory(context, story)].join("\n"),
    ...addOns.map((addOn) => buildRules(context, addOn)),
    buildContentLimits(context),
    buildJsonRules(context),
    sampleBlock(context, buildSample(context, addOns)),
  ]);
}

/** Sent into the same AI chat, so the game and the format are known there. */
export function buildAddOnsFixPrompt(problems: ImportProblem[], locale: GenerationLanguage = "ru"): string {
  const t = (ru: string, en: string) => (locale === "ru" ? ru : en);
  return section(t("Исправь свой ответ", "Fix your answer"), [
    t("Проверка нашла проблемы (путь: что не так):", "The check found problems (path: what is wrong):"),
    ...problems.map((item) => `- \`${item.path || "-"}\`: ${item.detail}`),
    t(
      "Верни весь ответ целиком в том же формате, с исправлениями: один блок JSON.",
      "Return the whole answer in the same format with the corrections: one JSON block.",
    ),
  ]);
}
