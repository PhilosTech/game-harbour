import { coversHiddenDie } from "@/ecosystems/living-chronicles/game-state";
import { describe, expect, it } from "vitest";
import { toDiceDraft, toDiceInput } from "../dice-draft";
import { addHiddenRow, defaultHiddenRows } from "../hidden-rows";

const dto = {
  level: "EXTENDED" as const,
  diceConfig: null,
  skills: [{ id: "s1", key: "tech", labelRu: "Техника", labelEn: "Tech" }],
  heroTags: [{ slotId: "a", tags: ["tech", "unknown"] }],
  relations: [{ id: "r1", slotAId: "a", slotBId: "gone", kind: "BOND" as const, noteRu: "", noteEn: "" }],
  warnings: [],
};

describe("dice draft", () => {
  it("keeps the hero's skill after its key is renamed", () => {
    const draft = toDiceDraft(dto);
    draft.skills = [{ ...draft.skills[0], key: "engineering" }];
    expect(toDiceInput(draft, ["a", "b"]).heroTags).toEqual([
      { slotId: "a", tags: ["engineering"] },
      { slotId: "b", tags: [] },
    ]);
  });

  it("leaves out removed skills and heroes", () => {
    const input = toDiceInput({ ...toDiceDraft(dto), skills: [] }, ["a"]);
    expect(input.heroTags).toEqual([{ slotId: "a", tags: [] }]);
    expect(input.relations).toEqual([]);
  });
});

describe("hidden event rows", () => {
  it("covers the die in a new table and after adding rows", () => {
    let rows = defaultHiddenRows();
    for (let count = rows.length; count < 12; count += 1) {
      rows = addHiddenRow(rows);
      expect(coversHiddenDie(rows)).toBe(true);
    }
    expect(rows).toHaveLength(12);
    expect(addHiddenRow(rows)).toHaveLength(12);
  });

  it("fills the free faces first", () => {
    expect(addHiddenRow(defaultHiddenRows().slice(0, 2)).at(-1)).toMatchObject({ min: 9, max: 12 });
  });
});
