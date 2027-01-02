import { z } from "zod";
import { generationSettingsSchema } from "@/ecosystems/living-chronicles/lib/generation-settings";
import { pruneTexts } from "@/ecosystems/living-chronicles/generation/draft/prune";
import {
  checkSkeleton,
  checkTexts,
  hasErrors,
  listMissingTexts,
  mergeSkeleton,
  mergeTexts,
  parseAnswer,
  type ImportContext,
  type SkeletonPatch,
  type TextsPatch,
} from "@/ecosystems/living-chronicles/generation/import";
import { problem } from "@/ecosystems/living-chronicles/generation/import/problems";
import { getForbiddenWords, type GenerationPass } from "@/ecosystems/living-chronicles/generation/prompt";
import { MAX_CHECKS_PER_SCENE, MAX_OUTCOMES_PER_SCENE } from "@/ecosystems/living-chronicles/generation/prompt/limits";
import {
  GENERATION_FORMAT_VERSION,
  type GameSkeleton,
  type GameTexts,
  type GenerationGameData,
  type ImportProblem,
} from "@/ecosystems/living-chronicles/generation/types";
import {
  gameStateInputSchema,
  hiddenTableSchema,
  sceneCheckInputSchema,
  sceneOutcomeInputSchema,
} from "./game-state-schemas";

export const saveGenerationSchema = z.object({
  mode: z.enum(["append", "replace"]),
  params: generationSettingsSchema,
  skeleton: z.record(z.string(), z.unknown()),
  texts: z.record(z.string(), z.unknown()),
});

export class GenerationInvalidError extends Error {
  constructor(public problems: ImportProblem[]) {
    super("Generated game is invalid");
    this.name = "GenerationInvalidError";
  }
}

function reparse(pass: GenerationPass, value: Record<string, unknown>) {
  const parsed = parseAnswer(JSON.stringify({ ...value, version: GENERATION_FORMAT_VERSION, pass }));
  if (parsed.status !== "ok" || hasErrors(parsed.problems)) throw new GenerationInvalidError(parsed.problems);
  return parsed.patch;
}

/** Runs the import rules again on what the client sent. */
export function prepareGeneration(input: z.infer<typeof saveGenerationSchema>, data: GenerationGameData) {
  const context: ImportContext = { params: input.params, data, forbiddenWords: getForbiddenWords() };
  const checked = checkSkeleton(mergeSkeleton(null, reparse("skeleton", input.skeleton) as SkeletonPatch), context);
  if (hasErrors(checked.problems)) throw new GenerationInvalidError(checked.problems);

  const { skeleton } = checked;
  const texts = pruneTexts(mergeTexts({ scenes: [], endings: [] }, reparse("texts", input.texts) as TextsPatch), skeleton);
  const missing = listMissingTexts(skeleton, texts);
  const problems = [
    ...missing.sceneKeys.map((key) => problem("error", "text_scene_missing", key, "Texts are missing", { key })),
    ...missing.endingKeys.map((key) =>
      problem("error", "text_ending_missing", `endings.${key}`, "Texts are missing", { key }),
    ),
    ...checkTexts(texts, context),
  ];
  if (hasErrors(problems)) throw new GenerationInvalidError(problems);
  return { skeleton, texts };
}

type ExistingKeys = { sceneKeys: string[]; variableKeys: string[]; endingKeys: string[]; hasFallback: boolean };

/** Append mode: a taken key is an error; the game keeps its own fallback ending. */
export function planAppend(skeleton: GameSkeleton, existing: ExistingKeys): GameSkeleton {
  const taken = (code: string, keys: string[], used: string[], prefix: string) =>
    keys
      .filter((key) => used.includes(key))
      .map((key) => problem("error", code, `${prefix}${key}`, "Key already exists", { key }));
  const problems = [
    ...taken("scene_key_taken", skeleton.scenes.map((scene) => scene.sceneKey), existing.sceneKeys, ""),
    ...taken("variable_key_taken", skeleton.variables.map((item) => item.key), existing.variableKeys, "variables."),
    ...taken("ending_key_taken", skeleton.endings.map((item) => item.key), existing.endingKeys, "endings."),
  ];
  if (problems.length > 0) throw new GenerationInvalidError(problems);
  return existing.hasFallback
    ? { ...skeleton, endings: skeleton.endings.filter((ending) => !ending.isFallback) }
    : skeleton;
}

const limits = z.object({
  state: gameStateInputSchema,
  scenes: z.array(
    z.object({
      checks: z.array(sceneCheckInputSchema).max(MAX_CHECKS_PER_SCENE),
      outcomes: z.array(sceneOutcomeInputSchema).max(MAX_OUTCOMES_PER_SCENE),
      hiddenTable: hiddenTableSchema,
      tasks: z.array(z.unknown()).max(20),
      illustrations: z.array(z.unknown()).max(20),
    }),
  ),
});

/** JSON fields to the editor's row shapes (spec 5.3), within the editor's limits. */
export function buildGenerationRows(skeleton: GameSkeleton, texts: GameTexts, slotIdByKey: Map<string, string>) {
  const slotId = (role: string | null) => (role === null ? null : (slotIdByKey.get(role) ?? null));
  const variables = skeleton.variables.map((variable) => ({
    key: variable.key,
    labelRu: variable.labelRu,
    labelEn: variable.labelEn,
    kind: variable.kind,
    minValue: variable.min,
    maxValue: variable.max,
    initialValue: variable.initial,
    options: variable.options ?? [],
    visibleToPlayers: variable.visibleToPlayers,
  }));
  const endings = [...skeleton.endings]
    .sort((a, b) => a.priority - b.priority)
    .map((ending) => {
      const written = texts.endings.find((item) => item.key === ending.key);
      return {
        key: ending.key,
        titleRu: ending.titleRu,
        titleEn: ending.titleEn,
        conditions: ending.conditions,
        isFallback: ending.isFallback,
        leaningRu: written?.leaningRu ?? "",
        leaningEn: written?.leaningEn ?? "",
        epilogueRu: written?.epilogueRu ?? "",
        epilogueEn: written?.epilogueEn ?? "",
      };
    });
  const scenes = skeleton.scenes.map((scene) => {
    const written = texts.scenes.find((item) => item.sceneKey === scene.sceneKey);
    return {
      sceneKey: scene.sceneKey,
      titleRu: scene.titleRu,
      titleEn: scene.titleEn,
      type: scene.type,
      contentRu: written?.contentRu ?? "",
      contentEn: written?.contentEn ?? "",
      hostOnlyNotes: written?.hostOnlyNotes ?? "",
      isHazardous: scene.isHazardous,
      hasPersonalEndings: scene.hasPersonalEndings,
      hiddenTable: scene.hiddenTable,
      tasks: scene.tasks.map((task) => {
        const text = written?.tasks.find((item) => item.key === task.key);
        return { key: task.key, textRu: text?.textRu ?? "", textEn: text?.textEn ?? "", heroSlotId: slotId(task.role) };
      }),
      checks: scene.checks.map((check) => ({
        group: check.group,
        mode: check.mode,
        die: check.die,
        traitKey: check.trait,
        dc: check.dc,
        // The hero of the task rolls for it.
        heroSlotId: slotId(scene.tasks.find((task) => task.key === check.task)?.role ?? null),
        taskKey: check.task,
        labelRu: check.labelRu,
        labelEn: check.labelEn,
        requiredTag: check.requiredTag,
        favoredSlotId: slotId(check.favoredRole),
      })),
      outcomes: scene.outcomes.map((outcome) => {
        const transition = written?.outcomes.find((item) => item.key === outcome.key);
        return {
          group: outcome.group,
          labelRu: outcome.labelRu,
          labelEn: outcome.labelEn,
          match: outcome.match,
          effects: outcome.effects,
          textRu: transition?.textRu ?? "",
          textEn: transition?.textEn ?? "",
        };
      }),
      illustrations: scene.illustrations.map(({ labelRu, labelEn }) => ({ labelRu, labelEn })),
    };
  });

  const result = limits.safeParse({ state: { variables, endings }, scenes });
  if (!result.success) {
    throw new GenerationInvalidError(
      result.error.issues.map((issue) => {
        const path = issue.path.join(".");
        return problem("error", "save_limits", path, issue.message, { path });
      }),
    );
  }
  return { variables: result.data.state.variables, endings: result.data.state.endings, scenes };
}
