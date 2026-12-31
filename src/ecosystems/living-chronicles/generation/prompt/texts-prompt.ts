import type { GameSkeleton, GenerationGameData, GenerationLanguage, GenerationParams } from "../types";
import type { TextBatch } from "./batches";
import { buildAddOnHints } from "./add-on-hints";
import { createPromptContext, joinSections, section, type PromptContext } from "./context";
import { buildDataBlock } from "./data-block";
import { buildIntro } from "./intro";
import { buildJsonRules, sampleBlock } from "./json-rules";
import { EPILOGUE_LENGTH } from "./limits";
import { buildTextsSelfCheck } from "./self-check";
import { dumpSkeleton } from "./skeleton-dump";
import { buildContentLimits, buildHostNotesRules, buildStoryRules, buildWritingRules } from "./story";
import { buildTextsSample } from "./texts-sample";

function buildRequest({ t }: PromptContext, skeleton: GameSkeleton, request: TextBatch): string {
  const scenes = request.sceneKeys.map((sceneKey) => {
    const scene = skeleton.scenes.find((item) => item.sceneKey === sceneKey);
    const outcomes = scene?.outcomes ?? [];
    const tasks = scene?.tasks.map((task) => task.key).join(", ") || t("нет", "none");
    const keys = outcomes.map((outcome) => outcome.key).join(", ") || t("нет", "none");
    return `- \`${sceneKey}\`, ${t("задания", "tasks")}: ${tasks}; ${t("исходы", "outcomes")}: ${keys}`;
  });
  return section(t("Что вернуть сейчас", "What to return now"), [
    scenes.length
      ? t(
          "Сцены (текст, заметки ведущего, тексты всех заданий, тексты переходов всех исходов):",
          "Scenes (text, host notes, texts of all tasks, transition texts for all outcomes):",
        )
      : null,
    ...scenes,
    request.endingKeys.length
      ? t(
          `Концовки («история склоняется к...» и эпилог ${EPILOGUE_LENGTH} символов): ${request.endingKeys.join(", ")}`,
          `Endings (a "the story is heading towards..." line and a ${EPILOGUE_LENGTH} character epilogue): ${request.endingKeys.join(", ")}`,
        )
      : null,
    t("Ничего сверх этого списка не возвращай.", "Return nothing beyond this list."),
  ]);
}

/** Pass B for one batch; the same call requests only the missing parts. */
export function buildTextsPrompt(
  gameData: GenerationGameData,
  params: GenerationParams,
  skeleton: GameSkeleton,
  request: TextBatch,
  locale: GenerationLanguage = "ru",
): string {
  const context = createPromptContext(gameData, params, locale);
  const { t } = context;
  return joinSections([
    buildIntro(context),
    section(t("Задача: проход B, тексты", "Task: pass B, the texts"), [
      t(
        "Каркас ниже проверен и окончателен: не меняй ключи, задания, проверки, исходы, эффекты и условия. Напиши тексты по нему.",
        "The skeleton below is checked and final: do not change keys, tasks, checks, outcomes, effects or conditions. Write the texts for it.",
      ),
    ]),
    buildDataBlock(context),
    section(t("Проверенный каркас", "Approved skeleton"), [dumpSkeleton(context, skeleton)]),
    buildRequest(context, skeleton, request),
    buildAddOnHints(context, "texts"),
    buildWritingRules(context),
    buildStoryRules(context),
    buildHostNotesRules(context, "texts"),
    buildContentLimits(context),
    buildJsonRules(context),
    sampleBlock(context, buildTextsSample(context, request.sceneKeys.length > 0, request.endingKeys.length > 0)),
    buildTextsSelfCheck(context),
  ]);
}
