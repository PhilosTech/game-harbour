import { describe, expect, it } from "vitest";
import { readGameLevel, readGenerationSettings } from "../generation-settings";

describe("readGenerationSettings", () => {
  it("falls back to standard defaults for a game without settings", () => {
    expect(readGenerationSettings(null)).toEqual({ level: "STANDARD", endingCount: 3, focusHeroes: "FEW" });
    expect(readGameLevel(null)).toBeNull();
  });

  it("fills missing fields from the stored level", () => {
    expect(readGenerationSettings({ level: "EXTENDED", languages: ["ru"] })).toEqual({
      level: "EXTENDED",
      endingCount: 4,
      focusHeroes: "MOST",
    });
  });

  it("keeps stored values", () => {
    expect(readGenerationSettings({ level: "STANDARD", endingCount: 2, focusHeroes: "ALL" })).toEqual({
      level: "STANDARD",
      endingCount: 2,
      focusHeroes: "ALL",
    });
  });
});
