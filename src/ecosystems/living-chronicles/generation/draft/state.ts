import { parseImportedScenes, type ImportedScene } from "@/lib/ai-scene-import";
import {
  applyTextsBatch,
  checkSkeleton,
  checkTexts,
  hasErrors,
  listMissingTexts,
  parseAnswer,
  type ImportContext,
} from "../import";
import { problem } from "../import/problems";
import type { GenerationPass } from "../prompt";
import type { GameSkeleton, GameTexts, GenerationParams, ImportProblem } from "../types";
import { pruneTexts } from "./prune";
import { applySkeletonPatch } from "./skeleton";

export type AnswerReport = {
  /** null when the answer could not be read at all. */
  pass: GenerationPass | null;
  repaired: boolean;
  truncated: boolean;
  problems: ImportProblem[];
};

export type GenerationDraft = {
  version: 1;
  /** null = the settings stored with the game. */
  settings: GenerationParams | null;
  skeleton: GameSkeleton | null;
  texts: GameTexts;
  answer: AnswerReport | null;
  /** A pasted answer in the old format without "version". */
  legacy: { scenes: ImportedScene[]; masterNotes: string } | null;
};

export function emptyDraft(): GenerationDraft {
  return { version: 1, settings: null, skeleton: null, texts: { scenes: [], endings: [] }, answer: null, legacy: null };
}

export function readDraft(stored: string | null): GenerationDraft {
  if (!stored) return emptyDraft();
  try {
    const value = JSON.parse(stored) as Partial<GenerationDraft> | null;
    const isValid = value?.version === 1 && Array.isArray(value.texts?.scenes) && Array.isArray(value.texts?.endings);
    return isValid ? { ...emptyDraft(), ...value } : emptyDraft();
  } catch {
    return emptyDraft();
  }
}

export function evaluateDraft(draft: GenerationDraft, context: ImportContext) {
  const { skeleton, texts, answer } = draft;
  const skeletonProblems = skeleton ? checkSkeleton(skeleton, context).problems : [];
  const textProblems = skeleton ? checkTexts(texts, skeleton, context) : [];
  const missing = skeleton ? listMissingTexts(skeleton, texts) : { sceneKeys: [], endingKeys: [] };
  const answerProblems = answer?.problems ?? [];
  const isAnswerBlocking = answer?.pass === "skeleton" && hasErrors(answerProblems);
  const canWriteTexts = Boolean(skeleton) && !hasErrors(skeletonProblems) && !isAnswerBlocking;
  const isComplete = missing.sceneKeys.length === 0 && missing.endingKeys.length === 0;
  const hasTextIssues = textProblems.length > 0 || (answer?.pass === "texts" && answerProblems.length > 0);
  const fixPass: GenerationPass = canWriteTexts && hasTextIssues ? "texts" : "skeleton";

  return {
    problems: [...answerProblems, ...skeletonProblems, ...textProblems],
    fixPass,
    fixProblems: [...answerProblems, ...(fixPass === "texts" ? textProblems : skeletonProblems)],
    missing,
    canWriteTexts,
    canSave: canWriteTexts && isComplete && !hasErrors(textProblems),
  };
}

export function pasteAnswer(draft: GenerationDraft, raw: string, context: ImportContext): GenerationDraft {
  const parsed = parseAnswer(raw);
  const { repaired, truncated } = parsed;
  const report = (pass: GenerationPass | null, problems: ImportProblem[]): GenerationDraft["answer"] => ({
    pass,
    repaired,
    truncated,
    problems,
  });

  if (parsed.status === "failed") return { ...draft, answer: report(null, parsed.problems) };

  if (parsed.status === "v1") {
    const result = parseImportedScenes(raw);
    if (!result.ok) {
      const code = `v1_${result.code.toLowerCase()}`;
      return { ...draft, answer: report(null, [problem("error", code, "", result.code)]) };
    }
    return { ...draft, legacy: { scenes: result.scenes, masterNotes: result.masterNotes }, answer: null };
  }

  if (parsed.pass === "skeleton") {
    const applied = applySkeletonPatch(draft.skeleton, parsed.patch, context.params);
    const { skeleton } = checkSkeleton(applied.skeleton, context);
    const texts = pruneTexts(draft.texts, skeleton, applied.isReplaced ? draft.skeleton : null);
    return { ...draft, skeleton, texts, legacy: null, answer: report("skeleton", parsed.problems) };
  }

  if (!draft.skeleton || !evaluateDraft({ ...draft, answer: null }, context).canWriteTexts) {
    const early = problem("error", "texts_before_skeleton", "", "Fix the skeleton before sending texts");
    return { ...draft, answer: report("texts", [early]) };
  }
  const result = applyTextsBatch(draft.texts, parsed.patch, draft.skeleton, context);
  return { ...draft, texts: result.texts, legacy: null, answer: report("texts", [...parsed.problems, ...result.problems]) };
}
