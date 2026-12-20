import { describe, expect, it } from "vitest";
import type { Narration } from "@/session-engine/room-events";
import type { ActiveSceneState } from "@/types/scene-play-state";
import { collectMainTextItems, nextShownOrder } from "../main-text-slot";

const scene: ActiveSceneState = {
  sceneKey: "terminal",
  sceneOrder: 2,
  text: "Scene text",
  textVisible: true,
  visibleTasks: [],
  visibleIllustrations: [],
};

const narration = (
  narrationId: string,
  visible: boolean,
  textRu = "Текст",
): Narration => ({
  narrationId,
  kind: "transition",
  textRu,
  textEn: "Text",
  visible,
});

describe("collectMainTextItems", () => {
  it("lists visible scene text first, then visible narrations", () => {
    const items = collectMainTextItems(
      scene,
      [narration("n1", true), narration("n2", false)],
      "ru",
    );
    expect(items.map((item) => item.id)).toEqual(["scene:terminal", "n1"]);
    expect(items[1]).toMatchObject({ kind: "transition", text: "Текст" });
  });

  it("skips hidden scene text and empty narrations", () => {
    const items = collectMainTextItems(
      { ...scene, textVisible: false },
      [narration("n1", true, " ")],
      "en",
    );
    expect(items.map((item) => item.id)).toEqual(["n1"]);
    expect(
      collectMainTextItems(null, [{ ...narration("n2", true, ""), textEn: "" }], "ru"),
    ).toEqual([]);
  });
});

describe("nextShownOrder", () => {
  it("puts a newly shown item on top", () => {
    expect(nextShownOrder(["n1"], ["scene:b", "n1"])).toEqual(["n1", "scene:b"]);
  });

  it("returns to the previous item when the top one is hidden", () => {
    expect(nextShownOrder(["scene:a", "n1"], ["scene:a"])).toEqual(["scene:a"]);
  });

  it("keeps the order on unrelated updates", () => {
    expect(nextShownOrder(["n2", "n1"], ["n1", "n2"])).toEqual(["n2", "n1"]);
  });
});
