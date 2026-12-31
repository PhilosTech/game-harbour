import { joinSections, section, type PromptContext } from "./context";

export function buildIntro({ t, params }: PromptContext): string {
  const languageNames = params.languages.map((language) =>
    language === "ru" ? t("русский", "Russian") : t("английский (британский)", "British English"),
  );
  return joinSections([
    t(
      "Ты сценарист настольных сюжетных игр с ведущим и игроками (не классический D&D). Игра ведётся в приложении Game Harbour.",
      "You write narrative tabletop games run by a host for players (not classic D&D). The game runs in the Game Harbour app.",
    ),
    section(t("Как читать этот запрос", "How to read this request"), [
      t(
        "- Блок «Данные игры» задан ведущим: его **обязательно** использовать.",
        "- The \"Game data\" block is set by the host: you **must** use it.",
      ),
      t(
        "- Всё остальное - пояснения к работе. Материал для игры из пояснений не брать.",
        "- Everything else is explanation. Take no game material from it.",
      ),
      t(
        "- Текст в угловых скобках `<...>` - заглушка: придумай содержимое сам. Образцы JSON показывают только форму; имена, роли, предметы и ситуации из них не использовать.",
        "- Text in angle brackets `<...>` is a placeholder: invent the content yourself. JSON samples show form only; never use names, roles, objects or situations from them.",
      ),
      t(`- Языки игры: ${languageNames.join(" и ")}.`, `- Game languages: ${languageNames.join(" and ")}.`),
      params.languages.length > 1
        ? t("- Тексты на двух языках передают один смысл естественной речью.", "- Both language versions carry the same meaning in natural wording.")
        : null,
    ]),
  ]);
}
