import type { GenerationGameData, GenerationLanguage, GenerationParams } from "../types";
import { buildAddOnHints } from "./add-on-hints";
import { createPromptContext, joinSections, section } from "./context";
import { buildDataBlock } from "./data-block";
import { buildDiceRules, buildHiddenEventRules, buildRelationRules, buildSkillRules } from "./dice";
import { buildEndingRules } from "./endings";
import { buildIntro } from "./intro";
import { buildJsonRules, sampleBlock } from "./json-rules";
import { buildMechanicsRules, buildTaskRules } from "./mechanics";
import { buildSkeletonSelfCheck } from "./self-check";
import { buildSkeletonSample } from "./skeleton-sample";
import { buildOutcomeRules, buildStateRules } from "./state";
import { buildContentLimits, buildHostNotesRules, buildIllustrationRules, buildStoryRules } from "./story";
import { buildFocusRules, buildStructureRules } from "./structure";

/** Pass A: variables, endings without epilogues and a short plan of every scene. */
export function buildSkeletonPrompt(
  gameData: GenerationGameData,
  params: GenerationParams,
  locale: GenerationLanguage = "ru",
): string {
  const context = createPromptContext(gameData, params, locale);
  const { t } = context;
  return joinSections([
    buildIntro(context),
    section(t("Задача: проход A, каркас", "Task: pass A, the skeleton"), [
      t(
        "Придумай только каркас игры: переменные, концовки с условиями, план сцен с заданиями, проверками, исходами и слотами картинок. Тексты сцен и эпилоги будут запрошены отдельно.",
        "Design only the skeleton: variables, endings with conditions, a scene plan with tasks, checks, outcomes and picture slots. Scene texts and epilogues will be requested separately.",
      ),
    ]),
    buildDataBlock(context),
    buildStructureRules(context),
    buildStoryRules(context),
    buildTaskRules(context),
    buildMechanicsRules(context),
    buildDiceRules(context),
    buildSkillRules(context),
    buildHiddenEventRules(context),
    buildRelationRules(context),
    buildStateRules(context),
    buildOutcomeRules(context),
    buildEndingRules(context),
    buildFocusRules(context),
    buildAddOnHints(context, "skeleton"),
    buildHostNotesRules(context, "skeleton"),
    buildIllustrationRules(context),
    buildContentLimits(context),
    buildJsonRules(context),
    sampleBlock(context, buildSkeletonSample(context)),
    buildSkeletonSelfCheck(context),
  ]);
}
