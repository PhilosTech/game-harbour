import { describe, expect, it } from "vitest";
import { buildTagRemap, normalisePair, remapRelations, remapTags } from "../dice-rows";
import { toCheckDto } from "../game-state-mappers";
import { checkData } from "../game-state-service";

describe("relation pairs", () => {
  it("puts the smaller slot id first", () => {
    expect(normalisePair({ slotAId: "b", slotBId: "a", kind: "BOND" })).toEqual({ slotAId: "a", slotBId: "b", kind: "BOND" });
    expect(normalisePair({ slotAId: "a", slotBId: "b" })).toEqual({ slotAId: "a", slotBId: "b" });
  });

  it("remaps copied slots, reorders them and drops unmapped pairs", () => {
    const slots = new Map([["a", "z"], ["b", "y"]]);
    const copied = remapRelations(
      [{ slotAId: "a", slotBId: "b" }, { slotAId: "a", slotBId: "gone" }],
      (id) => slots.get(id) ?? null,
    );
    expect(copied).toEqual([{ slotAId: "y", slotBId: "z" }]);
  });
});

describe("skill key changes", () => {
  const stored = [{ id: "1", key: "tech" }, { id: "2", key: "medicine" }];

  it("follows a rename and clears a removed skill", () => {
    const remap = buildTagRemap(stored, [{ id: "1", key: "engineering" }]);
    expect(remapTags(["tech", "medicine", "other"], remap)).toEqual(["engineering", "other"]);
  });

  it("keeps swapped keys apart", () => {
    const remap = buildTagRemap(stored, [{ id: "1", key: "medicine" }, { id: "2", key: "tech" }]);
    expect(remapTags(["tech"], remap)).toEqual(["medicine"]);
    expect(remapTags(["medicine"], remap)).toEqual(["tech"]);
  });

  it("keeps references when a skill is added again under the same key", () => {
    const remap = buildTagRemap(stored, [{ key: "tech" }, { id: "2", key: "medicine" }]);
    expect(remapTags(["tech"], remap)).toEqual(["tech"]);
  });
});

describe("check dice fields", () => {
  const row = {
    id: "c1", sceneId: "s1", order: 1, group: "roll", mode: "SKILL" as const, die: 20,
    traitKey: null, dc: 12, heroSlotId: null, requiredTag: "tech", favoredSlotId: "slot-1",
    taskKey: "repair", labelRu: "w", labelEn: "w",
  };

  it("round-trips through the DTO", () => {
    expect(checkData(toCheckDto(row), 0)).toMatchObject({ requiredTag: "tech", favoredSlotId: "slot-1", taskKey: "repair", labelRu: "w" });
  });

  it("drops them from scale checks", () => {
    expect(checkData({ ...toCheckDto(row), mode: "SCALE" }, 0)).toMatchObject({ requiredTag: null, favoredSlotId: null });
  });
});
