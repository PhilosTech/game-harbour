import { describe, expect, it } from "vitest";
import { assignStableKeys, createSetupKeys } from "@/lib/setup-key";

type Row = { id?: string; labelRu: string; labelEn: string };

const label = (labelEn: string, labelRu = ""): Row => ({ labelRu, labelEn });

describe("createSetupKeys", () => {
  it("skips reserved keys", () => {
    expect(createSetupKeys([label("Engineer")], "role", ["engineer"])).toEqual(["engineer_2"]);
  });
});

describe("assignStableKeys", () => {
  const existing = [
    { id: "a", key: "engineer" },
    { id: "b", key: "doctor" },
  ];

  it("keeps the key of a saved row even if its label changed", () => {
    const rows = assignStableKeys([{ id: "a", ...label("Mechanic") }], existing, "role");
    expect(rows).toEqual([{ id: "a", key: "engineer", ...label("Mechanic") }]);
  });

  it("gives new rows a key that does not clash with kept rows", () => {
    const rows = assignStableKeys([{ id: "a", ...label("Engineer") }, label("Engineer")], existing, "role");
    expect(rows.map((row) => row.key)).toEqual(["engineer", "engineer_2"]);
    expect(rows[1].id).toBeUndefined();
  });

  it("treats unknown and repeated ids as new rows", () => {
    const rows = assignStableKeys(
      [{ id: "b", ...label("Doctor") }, { id: "b", ...label("Doctor") }, { id: "zzz", ...label("Pilot") }],
      existing,
      "role",
    );
    expect(rows.map((row) => [row.id, row.key])).toEqual([
      ["b", "doctor"],
      [undefined, "doctor_2"],
      [undefined, "pilot"],
    ]);
  });
});
