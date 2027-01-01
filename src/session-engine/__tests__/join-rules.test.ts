import { describe, expect, it } from "vitest";
import { decideJoin } from "../join-rules";

describe("decideJoin", () => {
  it("lets a free name into the lobby", () => {
    expect(decideJoin({ phase: "LOBBY", nameOwnerId: null })).toBe("create");
  });

  it("refuses a name another device holds in the lobby", () => {
    expect(decideJoin({ phase: "LOBBY", nameOwnerId: "p1" })).toBe("name_taken");
    expect(
      decideJoin({ phase: "LOBBY", nameOwnerId: "p1", devicePlayerId: "p2" }),
    ).toBe("name_taken");
  });

  it("returns the same device to its own player", () => {
    expect(
      decideJoin({ phase: "LOBBY", nameOwnerId: "p1", devicePlayerId: "p1" }),
    ).toBe("return");
  });

  it("returns a known name to a running game from any device", () => {
    expect(decideJoin({ phase: "ACTIVE", nameOwnerId: "p1" })).toBe("return");
  });

  it("keeps new names out of a running game", () => {
    expect(decideJoin({ phase: "ACTIVE", nameOwnerId: null })).toBe(
      "not_in_session",
    );
  });
});
