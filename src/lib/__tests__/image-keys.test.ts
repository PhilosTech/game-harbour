import { describe, expect, it } from "vitest";
import { buildImageKey, findImageKey, ownImageKey, selectUnusedKeys } from "../image-keys";

const BASE = "https://files.test/bucket";
const input = { game: { id: "g1", slug: "my-game" }, sceneId: "s1", kind: "background", extension: "webp" } as const;

describe("image keys", () => {
  it("puts the game name in the folder and never repeats a key", () => {
    const key = buildImageKey(input);
    expect(key).toMatch(/^games\/my-game_g1\/scenes\/s1\/background-[\w-]+\.webp$/);
    expect(buildImageKey(input)).not.toBe(key);
  });

  it("finds the key it has built in an address", () => {
    const key = buildImageKey(input);
    expect(findImageKey(`https://old-host.test/${key}`)).toBe(key);
    expect(ownImageKey(`${BASE}/${key}`, `${BASE}/`)).toBe(key);
  });

  it("treats only our own storage as deletable", () => {
    expect(ownImageKey("https://elsewhere.test/games/a/b.webp", BASE)).toBeNull();
    expect(ownImageKey(`${BASE}/covers/a.webp`, BASE)).toBeNull();
    expect(ownImageKey(`${BASE}/covers/games/a.webp`, BASE)).toBeNull();
    expect(ownImageKey("games/a.webp", "")).toBeNull();
    expect(ownImageKey(null, BASE)).toBeNull();
  });
});

describe("selectUnusedKeys", () => {
  const now = new Date("2026-06-20T00:00:00Z");
  const old = new Date("2026-06-01T00:00:00Z");

  it("keeps used, fresh and undated files", () => {
    const objects = [
      { key: "games/used", lastModified: old },
      { key: "games/unused", lastModified: old },
      { key: "games/fresh", lastModified: new Date("2026-06-14T00:00:00Z") },
      { key: "games/undated", lastModified: undefined },
    ];
    expect(selectUnusedKeys(objects, new Set(["games/used"]), now)).toEqual(["games/unused"]);
  });
});
