import { describe, expect, it } from "vitest";
import { applyTextsBatch, checkTexts, listMissingTexts } from "..";
import type { GameTexts } from "../../types";
import { context, endingTexts, sceneTexts, skeleton, texts, textsPatch } from "./fixtures";

const empty: GameTexts = { scenes: [], endings: [] };

const codes = (mutate: (draft: GameTexts) => void) => {
  const draft = texts();
  mutate(draft);
  return checkTexts(draft, context()).map((item) => item.code);
};

const apply = (batch: Parameters<typeof applyTextsBatch>[1], current = empty, requested = {}) =>
  applyTextsBatch(current, batch, skeleton(), requested);

describe("checkTexts", () => {
  it("accepts valid texts", () => {
    expect(apply(textsPatch())).toMatchObject({ accepted: true, problems: [] });
    expect(checkTexts(texts(), context())).toEqual([]);
  });

  it("accepts texts of any length", () => {
    expect(
      codes((d) => {
        d.scenes[0].contentEn = "Short.";
        d.endings[0].epilogueRu = "Длинно. ".repeat(300);
      }),
    ).toEqual([]);
  });

  it.each<[string, (draft: GameTexts) => void]>([
    ["text_missing", (d) => (d.scenes[0].outcomes[0].textRu = "")],
    ["forbidden_word", (d) => (d.scenes[0].hostOnlyNotes = "The GENERATOR.")],
  ])("reports %s", (code, mutate) => {
    expect(codes(mutate)).toContain(code);
  });
});

describe("applyTextsBatch", () => {
  it.each<[string, Parameters<typeof applyTextsBatch>[1]]>([
    ["text_scene_unknown", { scenes: [sceneTexts("scene_09")] }],
    ["text_ending_unknown", { endings: [endingTexts("other")] }],
    ["text_outcome_unknown", { scenes: [{ ...sceneTexts("scene_01"), outcomes: [{ key: "x", textRu: "t", textEn: "t" }] }] }],
    ["text_outcome_missing", { scenes: [{ ...sceneTexts("scene_01"), outcomes: [] }] }],
    ["text_task_unknown", { scenes: [{ ...sceneTexts("scene_01"), tasks: [{ key: "x", textRu: "t", textEn: "t" }] }] }],
    ["text_task_missing", { scenes: [{ ...sceneTexts("scene_01"), tasks: [] }] }],
    ["texts_empty", {}],
  ])("rejects the whole batch with %s", (code, batch) => {
    const result = apply(batch);
    expect(result.accepted).toBe(false);
    expect(result.texts).toBe(empty);
    expect(result.problems.map((item) => item.code)).toContain(code);
  });

  it("rejects a batch without a requested scene or ending", () => {
    const result = apply({ scenes: [sceneTexts("scene_01")] }, empty, {
      sceneKeys: ["scene_01", "scene_02"],
      endingKeys: ["lost"],
    });
    expect(result.problems.map((item) => item.code)).toEqual(["text_scene_missing", "text_ending_missing"]);
  });

  it("accumulates batches and merges a partial fix", () => {
    const first = apply({ scenes: [sceneTexts("scene_01")] });
    expect(listMissingTexts(skeleton(), first.texts)).toEqual({
      sceneKeys: ["scene_02"],
      endingKeys: ["saved", "lost"],
    });
    const second = apply({ scenes: [sceneTexts("scene_02")], endings: [endingTexts("saved")] }, first.texts);
    const fixed = apply(
      { scenes: [{ sceneKey: "scene_01", outcomes: [{ key: "low", textRu: "new", textEn: "new" }] }] },
      second.texts,
    );
    expect(fixed.accepted).toBe(true);
    expect(fixed.texts.scenes).toHaveLength(2);
    expect(fixed.texts.scenes[0].outcomes).toHaveLength(6);
    expect(fixed.texts.scenes[0].outcomes[2].textEn).toBe("new");
    expect(fixed.texts.scenes[0].contentEn).toHaveLength(700);
  });
});
