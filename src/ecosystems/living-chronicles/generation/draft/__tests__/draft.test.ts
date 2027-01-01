import { describe, expect, it } from "vitest";
import type { SkeletonPatch } from "../../import";
import { emptyDraft, evaluateDraft, pasteAnswer, readDraft } from "../state";
import { applySkeletonPatch, isReplacement } from "../skeleton";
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

describe("generation draft, dice parts", () => {
  const skill = (key: string) => ({ key, labelRu: key, labelEn: key });
  const expected = { ...context.params, heroKeys: ["engineer"] };
  const draft = () => ({
    ...fullDraft().skeleton!,
    skillTags: ["a", "b", "c", "d", "e"].map(skill),
    heroTags: [{ role: "engineer", tags: ["a"] }],
  });
  const full = skeletonAnswer() as unknown as SkeletonPatch;

  it("keeps the parts a full skeleton leaves out", () => {
    const { skeleton, isReplaced } = applySkeletonPatch(draft(), full, expected);
    expect(isReplaced).toBe(true);
    expect(skeleton.skillTags).toHaveLength(5);
    expect(skeleton.heroTags).toHaveLength(1);
  });

  it("merges when a sent list would lose entries", () => {
    const twoHeroes = { ...expected, heroKeys: ["engineer", "pilot"] };
    const { skeleton, isReplaced } = applySkeletonPatch(draft(), { ...full, skillTags: [skill("z")] }, twoHeroes);
    expect(isReplaced).toBe(false);
    expect(skeleton.skillTags).toHaveLength(6);
  });

  it("drops extra skills in a game with one role", () => {
    const skillTags = ["a", "b", "c"].map(skill);
    const { skeleton } = applySkeletonPatch(draft(), { ...full, skillTags }, expected);
    expect(skeleton.skillTags).toEqual(skillTags);
  });

  it("drops an extra scene sent out of a full skeleton", () => {
    const wrong = { ...draft(), scenes: [...draft().scenes, { ...draft().scenes[0], sceneKey: "extra" }] };
    const { skeleton } = applySkeletonPatch(wrong, full, { ...expected, sceneCount: 2 });
    expect(skeleton.scenes.map((scene) => scene.sceneKey)).toEqual(["scene_01", "scene_02"]);
  });

  it("removes a broken relation with a full skeleton", () => {
    const relation = { roleA: "engineer", roleB: "ghost", kind: "BOND" as const, noteRu: "", noteEn: "" };
    const current = { ...draft(), relations: [relation] };
    const { skeleton } = applySkeletonPatch(current, { ...full, relations: [] }, expected);
    expect(skeleton.relations).toEqual([]);
  });

  it("loads a draft stored before the dice parts existed", () => {
    const stored = JSON.parse(json(fullDraft()));
    for (const name of ["skillTags", "heroTags", "relations"]) delete stored.skeleton[name];
    for (const scene of stored.skeleton.scenes) {
      delete scene.isHazardous;
      delete scene.hiddenTable;
      for (const check of scene.checks) {
        delete check.requiredTag;
        delete check.favoredRole;
      }
    }
    const loaded = readDraft(json(stored));
    expect(loaded).toEqual(fullDraft());
    // Unchanged items keep their texts when the same skeleton arrives again.
    expect(pasteAnswer(loaded, json(skeletonAnswer()), context).texts.scenes).toHaveLength(2);
  });
});
