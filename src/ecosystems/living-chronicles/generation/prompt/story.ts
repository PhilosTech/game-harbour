import { section, type PromptContext } from "./context";
import { SCENE_TEXT_LENGTH } from "./limits";

export function buildStoryRules({ t }: PromptContext): string {
  return section(t("Драма и NPC", "Drama and NPCs"), [
    t(
      "- Игра должна оживать за столом: сюрпризы, реакции, выбор со ставкой.",
      "- The game must come alive at the table: surprises, reactions, choices with stakes.",
    ),
    t(
      "- 2-4 именованных NPC из мира этой игры (заданные ведущим - обязательно): они говорят, скрывают, помогают, мешают.",
      "- 2-4 named NPCs from this game's world (those given by the host are mandatory): they talk, hide things, help, obstruct.",
    ),
    t(
      "- Каждый NPC появляется минимум в двух сценах и делает что-то важное; сюжетные нити проходят через все три акта.",
      "- Each NPC appears in at least two scenes and does something that matters; plot threads run through all three acts.",
    ),
    t(
      "- Препятствие - не всегда человек: обстоятельства, нехватка, моральный выбор, время. Минимум одна сцена без противника-NPC.",
      "- An obstacle is not always a person: circumstances, shortage, moral choice, time. At least one scene has no NPC opponent.",
    ),
    t(
      "- Логистика героев сходится: как прибыли, как уезжают, чем владеют и к чему имеют доступ.",
      "- The heroes' logistics add up: how they arrived, how they leave, what they own and can access.",
    ),
  ]);
}

export function buildWritingRules({ t, params, hasHeroes }: PromptContext): string {
  return section(t("Стиль текста и задания", "Writing style and tasks"), [
    t(
      `- Текст сцены: живая короткая проза, ${SCENE_TEXT_LENGTH} символов на каждом языке. Длина разная от сцены к сцене: короче там, где важен темп, длиннее там, где важна обстановка. Показывай сцену, не пересказывай правила и не решай за игроков.`,
      `- Scene text: vivid short prose, ${SCENE_TEXT_LENGTH} characters in each language. The length varies from scene to scene: shorter where pace matters, longer where the setting does. Show the scene, do not narrate rules or decide for players.`,
    ),
    params.languages.includes("en")
      ? t("- В английских текстах - английские кавычки “ ”, не «ёлочки».", "- English texts use English quotation marks “ ”, not « ».")
      : null,
    t("- Первая сцена - атмосферное вступление, последняя - сильный финал.", "- The first scene is an atmospheric opening, the last a strong finale."),
    t(
      "- Текст задания: до 160 символов, повелительный. Из него ясно, что герой делает прямо сейчас, чего добивается и чем рискует. Он подходит к любому способу из каркаса и не перечисляет их: приложение покажет способы само.",
      "- Task text: up to 160 characters, imperative. It makes clear what the hero does right now, what they want to achieve and what they risk. It fits every way in the skeleton and does not list them: the app shows the ways itself.",
    ),
    hasHeroes
      ? t("- Именное задание соответствует профилю роли.", "- A named task fits the role's profile.")
      : null,
    t(
      "- Никаких заданий «расскажи», «опиши» или «вспомни»: каждое решается броском или выбором из каркаса.",
      "- No tasks to tell, describe or recall something: each one is settled by a roll or a decision from the skeleton.",
    ),
    t(
      "- Текст перехода исхода: 1-3 предложения для чтения вслух. Говорит, что именно вышло у героя и что от этого изменилось; согласуется со способом и эффектами исхода.",
      "- Outcome transition text: 1-3 sentences to read aloud. It says what came of the hero's action and what changed because of it, in line with the way and the outcome's effects.",
    ),
    t(
      "- Переход понятен сам по себе: игроки не слышат название исхода и способа. Не продолжай название, а назови в тексте, что произошло. Действующее лицо сначала названо, потом «он» или «она»; у реплики ясно, кто говорит.",
      "- The transition makes sense on its own: players do not hear the outcome's or the way's label. Do not continue the label; say in the text what happened. Name a character before using \"he\" or \"she\", and make it clear who speaks each line.",
    ),
    hasHeroes
      ? t(
          "- Именное задание может достаться другому герою, если роль никто не взял. Поэтому переход рассказывает о деле, а не о прошлом, внешности и привычках роли. Исключение - личные финалы.",
          "- Another hero may do a named task when nobody took its role. So the transition is about the deed, not about the role's past, looks or habits. Personal endings are the exception.",
        )
      : null,
    t(
      "- Текст звучит вслух как живая речь: фразы связаны между собой, ясно, кто действует и почему. Короткая фраза - редкий приём для паузы или удара; не дроби мысль на цепочку обрывков.",
      "- The text sounds like natural speech when read aloud: sentences connect, it is clear who acts and why. A short sentence is a rare device for a pause or a punch; do not chop one thought into a string of fragments.",
    ),
  ]);
}

export function buildContentLimits({ t }: PromptContext): string {
  return section(t("Ограничения контента", "Content restrictions"), [
    t(
      "- Без магии, мистики и сверхъестественного в любом сеттинге. Конфликты строятся на людях, технике, среде и случае; необъяснённое допустимо без мистической подоплёки.",
      "- No magic, mysticism or the supernatural in any setting. Conflict comes from people, technology, environment and chance; the unexplained is fine without a mystical basis.",
    ),
    t("- Без расовых, этнических и национальных стереотипов.", "- No racial, ethnic or national stereotypes."),
    t("- Без реальной политики, религии и пропаганды; ни одна сторона конфликта не однозначно права.", "- No real-world politics, religion or propaganda; no side of a conflict is simply right."),
    t("- Без жестокого насилия в текстах для игроков, сексуального контента и грубой лексики.", "- No graphic violence in player-facing text, no sexual content, no crude language."),
    t("- Тёмные темы допустимы, если служат драме и выбору. Игра комфортна для любой аудитории.", "- Dark themes are fine when they serve drama and choice. The game suits any audience."),
  ]);
}

export function buildHostNotesRules({ t, params, hasHeroes }: PromptContext, pass: "skeleton" | "texts"): string {
  const language = params.languages.includes("ru") ? t("русском", "Russian") : t("английском", "English");
  const field = pass === "skeleton" ? "masterNotes" : "hostOnlyNotes";
  const title = t("Заметки ведущего", "Host notes");
  const languageRule = t(
    `- \`${field}\` пиши на ${language} языке; игроки этого не видят.`,
    `- Write \`${field}\` in ${language}; players never see it.`,
  );
  if (pass === "skeleton") {
    return section(title, [
      languageRule,
      t(
        "- `masterNotes`: NPC (роль, характер, что скрывает), тайны и общий контекст; читается за две минуты. Каждый раздел начинай с короткого заголовка на отдельной строке с двоеточием в конце, перечисления пиши списком, каждый пункт с новой строки через `- `.",
        "- `masterNotes`: NPCs (role, character, what they hide), secrets and overall context; a two-minute read. Start each section with a short heading on its own line ending in a colon; write enumerations as a list, each item on a new line after `- `.",
      ),
    ]);
  }
  return section(title, [
    languageRule,
    hasHeroes
      ? t(
          "- `hostOnlyNotes`, три слоя: тайны и скрытый контекст; подсказки, если группа застряла; чья сильная сторона или слабость работает и когда включить штраф.",
          "- `hostOnlyNotes`, three layers: secrets and hidden context; hints if the group is stuck; whose strength or weakness is in play and when to apply the penalty.",
        )
      : t(
          "- `hostOnlyNotes`, три слоя: тайны и скрытый контекст; подсказки, если группа застряла; кому из участников подойдёт момент по характеристикам.",
          "- `hostOnlyNotes`, three layers: secrets and hidden context; hints if the group is stuck; who suits the moment by trait.",
        ),
  ]);
}

export function buildIllustrationRules({ t }: PromptContext): string {
  return section(t("Иллюстрации", "Illustrations"), [
    t(
      "- 0-2 слота на сцену, только где картинка нужна: подпись 2-6 слов, называющая место, предмет или NPC этой игры. Без описаний внешнего вида и без URL.",
      "- 0-2 slots per scene, only where a picture is needed: a 2-6 word label naming a place, object or NPC of this game. No visual description, no URLs.",
    ),
  ]);
}
