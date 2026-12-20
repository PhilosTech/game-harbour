import { describe, expect, it } from "vitest";
import { syncById } from "../sync-by-id";

describe("syncById", () => {
  it("removes missing rows, updates known ones and creates the rest in order", async () => {
    const calls: string[] = [];
    await syncById(["a", "b"], [{ id: "b" }, { id: "x" }, {}], {
      remove: async (ids) => calls.push(`remove ${ids.join(",")}`),
      update: async (id, _row, index) => calls.push(`update ${id} #${index}`),
      create: async (_row, index) => calls.push(`create #${index}`),
    });
    expect(calls).toEqual(["remove a", "update b #0", "create #1", "create #2"]);
  });

  it("updates a repeated id once and creates the copy", async () => {
    const calls: string[] = [];
    await syncById(["a"], [{ id: "a" }, { id: "a" }], {
      remove: async () => calls.push("remove"),
      update: async (id) => calls.push(`update ${id}`),
      create: async () => calls.push("create"),
    });
    expect(calls).toEqual(["update a", "create"]);
  });
});
