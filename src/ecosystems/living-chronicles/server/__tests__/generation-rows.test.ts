import { describe, expect, it } from "vitest";
import { context, fullDraft } from "@/ecosystems/living-chronicles/generation/draft/__tests__/fixtures";
import { buildGenerationRows, GenerationInvalidError, planAppend, prepareGeneration } from "../generation-rows";

const request = () => {
  const { skeleton, texts } = fullDraft();
  return { mode: "replace" as const, params: context.params, skeleton: skeleton!, texts };
};

const codes = (run: () => unknown) => {
  try {
    run();
    return [];
  } catch (error) {
    return (error as GenerationInvalidError).problems.map((item) => item.code);
  }
};

const nothing = { sceneKeys: [], variableKeys: [], endingKeys: [], hasFallback: false };

describe("generation save", () => {
  it("maps answer fields to database rows", () => {
    const { skeleton, texts } = prepareGeneration(request(), context.data);
    const rows = buildGenerationRows(skeleton, texts, new Map([["engineer", "slot-1"]]));

    expect(rows.variables[0]).toMatchObject({ minValue: 0, maxValue: 6, initialValue: 6 });
    expect(rows.endings.map((ending) => ending.key)).toEqual(["truth", "silence"]);
    expect(rows.scenes[0].checks[0]).toMatchObject({ traitKey: "languages", heroSlotId: "slot-1", dc: 12 });
    expect(rows.scenes[0].tasks[0].heroSlotId).toBe("slot-1");
    expect(rows.scenes[0].outcomes[1]).toMatchObject({ textRu: "Переход", group: "roll" });
    expect(rows.scenes[0].outcomes[1]).not.toHaveProperty("key");
    expect(rows.scenes[0].illustrations).toEqual([{ labelRu: "Экран", labelEn: "Экран" }]);
  });

  it("does not trust the client", () => {
    const broken = request();
    broken.texts = { scenes: broken.texts.scenes.slice(1), endings: broken.texts.endings };
    expect(codes(() => prepareGeneration(broken, context.data))).toContain("text_scene_missing");
    expect(codes(() => prepareGeneration(request(), { ...context.data, heroes: [] }))).toContain("unknown_hero_slot");
  });

  it("rejects taken keys when appending", () => {
    const { skeleton } = prepareGeneration(request(), context.data);
    const existing = { ...nothing, sceneKeys: ["scene_01"], variableKeys: ["heat"], endingKeys: ["truth"] };
    expect(codes(() => planAppend(skeleton, existing))).toEqual([
      "scene_key_taken",
      "variable_key_taken",
      "ending_key_taken",
    ]);
  });

  it("keeps the game's own fallback ending when appending", () => {
    const { skeleton } = prepareGeneration(request(), context.data);
    expect(planAppend(skeleton, nothing).endings).toHaveLength(2);
    expect(planAppend(skeleton, { ...nothing, hasFallback: true }).endings.map((item) => item.key)).toEqual(["truth"]);
  });
});
