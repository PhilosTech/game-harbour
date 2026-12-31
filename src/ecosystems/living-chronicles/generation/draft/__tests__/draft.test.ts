import { describe, expect, it } from "vitest";
import type { SkeletonPatch } from "../../import";
import { emptyDraft, evaluateDraft, pasteAnswer, readDraft } from "../state";
import { isReplacement } from "../skeleton";
import { context, fullDraft, skeletonAnswer, textsAnswer } from "./fixtures";

const json = (value: unknown) => JSON.stringify(value);

describe("generation draft", () => {
  it("collects a skeleton and then its texts", () => {
    const draft = fullDraft();
    const state = evaluateDraft(draft, context);
    expect(state.problems.filter((item) => item.severity === "error")).toEqual([]);
    expect(state.canSave).toBe(true);
  });

  it("refuses texts before a correct skeleton", () => {
    const draft = pasteAnswer(emptyDraft(), json(textsAnswer()), context);
    expect(draft.answer?.problems[0].code).toBe("texts_before_skeleton");
    expect(draft.texts.scenes).toEqual([]);
  });

  it("keeps the draft when the answer cannot be read", () => {
    const draft = pasteAnswer(fullDraft(), "no json here {{{", context);
    expect(draft.skeleton).not.toBeNull();
    expect(draft.answer?.pass).toBeNull();
  });

  it("routes an answer without version to the old format", () => {
    const scenes = [{ sceneKey: "intro", contentRu: "Текст", contentEn: "Text" }];
    const draft = pasteAnswer(emptyDraft(), json({ scenes }), context);
    expect(draft.legacy?.scenes).toHaveLength(1);
  });

  it("replaces with a full skeleton and merges a fix", () => {
    const { skeleton } = fullDraft();
    const full = skeletonAnswer() as unknown as SkeletonPatch & ReturnType<typeof skeletonAnswer>;
    expect(isReplacement(skeleton!, full, context.params)).toBe(true);
    expect(isReplacement(skeleton!, { endings: full.endings }, context.params)).toBe(false);
    expect(isReplacement(skeleton!, { ...full, scenes: full.scenes.slice(1) }, context.params)).toBe(false);
    expect(isReplacement(skeleton!, { ...full, endings: full.endings.slice(1) }, context.params)).toBe(false);
  });

  it("deletes an extra ending on replacement and asks again for changed texts", () => {
    const full = skeletonAnswer() as unknown as SkeletonPatch & ReturnType<typeof skeletonAnswer>;
    const extra = { ...full.endings[0], key: "extra", priority: 3 };
    const wrong = pasteAnswer(emptyDraft(), json({ ...full, endings: [...full.endings, extra] }), context);
    const fixed = pasteAnswer(wrong, json(full), context);
    expect(fixed.skeleton?.endings.map((ending) => ending.key)).toEqual(["truth", "silence"]);

    const changed = skeletonAnswer();
    changed.scenes[0].summaryRu = "Другое";
    const replaced = pasteAnswer(fullDraft(), json(changed), context);
    expect(replaced.texts.scenes.map((scene) => scene.sceneKey)).toEqual(["scene_02"]);
    expect(evaluateDraft(replaced, context).missing.sceneKeys).toEqual(["scene_01"]);
  });

  it("survives a reload and ignores broken storage", () => {
    const draft = fullDraft();
    expect(readDraft(json(draft))).toEqual(draft);
    expect(readDraft("{oops")).toEqual(emptyDraft());
    expect(readDraft(json({ version: 9 }))).toEqual(emptyDraft());
  });
});
