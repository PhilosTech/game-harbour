import { describe, expect, it } from "vitest";
import { defaultGenerationSettings, readGameLevel, readGenerationSettings } from "../generation-settings";

describe("readGenerationSettings", () => {
  it("falls back to standard defaults for a game without settings", () => {
    expect(readGenerationSettings(null)).toEqual(defaultGenerationSettings("STANDARD"));
    expect(readGameLevel(null)).toBeNull();
  });

  it("reads settings stored before stage 2", () => {
    expect(readGenerationSettings({ level: "EXTENDED", endingCount: 2, focusHeroes: "ALL" })).toEqual({
      ...defaultGenerationSettings("EXTENDED"),
      endingCount: 2,
      focusHeroes: "ALL",
    });
  });

  it("replaces only the broken fields", () => {
    const settings = readGenerationSettings({ sceneCount: 30, durationMinutes: 90, languages: [], plot: "Heist" });
    expect(settings).toEqual({ ...defaultGenerationSettings(), durationMinutes: 90, plot: "Heist" });
  });
});
