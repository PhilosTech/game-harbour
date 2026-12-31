import { section, type PromptContext } from "./context";

export function buildJsonRules({ t }: PromptContext): string {
  return section(t("Формат ответа", "Response format"), [
    t("- Ответ - один блок кода с одним объектом JSON, без текста до и после и без комментариев.", "- Answer with one code block holding one JSON object, no text before or after, no comments."),
    t("- Переносы строк внутри текстов - только `\\n`; кавычки внутри текстов - «», а не \".", "- Inside texts use only `\\n` for line breaks and «» for quotes, never \"."),
    t("- Все скобки закрыты, висячих запятых нет.", "- Close every bracket, no trailing commas."),
    t("- Все новые ключи (переменные, варианты, концовки, сцены, группы, исходы) - латиница в нижнем регистре, snake_case.", "- All new keys (variables, options, endings, scenes, groups, outcomes) are lowercase latin snake_case."),
    t(
      "- В образце заглушка на месте числа означает число без кавычек. Количество элементов в образце не задаёт количество в ответе.",
      "- Where the sample has a placeholder for a number, write a bare number. The number of items in the sample does not set the number in your answer.",
    ),
  ]);
}

export function jsonBlock(value: unknown): string {
  return ["```json", JSON.stringify(value, null, 2), "```"].join("\n");
}

export function sampleBlock({ t }: PromptContext, value: unknown): string {
  return [
    t(
      "Образец формы. Имена, роли, предметы и ситуации из него не использовать:",
      "Sample of form. Do not use names, roles, objects or situations from it:",
    ),
    jsonBlock(value),
  ].join("\n");
}
