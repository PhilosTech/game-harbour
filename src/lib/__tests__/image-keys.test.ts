import { describe, expect, it } from "vitest";
import { buildImageKey, findImageKey, ownImageKey, selectUnusedKeys } from "../image-keys";

const BASE = "https://files.test/bucket";
const input = { game: { id: "g1", slug: "my-game", host: { id: "u1", displayName: "Ann Lee" } }, sceneId: "s1", kind: "background", extension: "webp" } as const;

describe("image keys", () => {
  it("puts the host and the game in the folder and never repeats a key", () => {
    const key = buildImageKey(input);
    expect(key).toMatch(/^users\/ann-lee_u1\/my-game_g1\/scenes\/s1\/background-[\w-]+\.webp$/);
    expect(buildImageKey(input)).not.toBe(key);
  });

  it("falls back when the display name gives no latin letters", () => {
    const host = { id: "u1", displayName: "Аня" };
    expect(buildImageKey({ ...input, game: { ...input.game, host } })).toMatch(/^users\/host_u1\//);
    expect(buildImageKey({ ...input, game: { ...input.game, host: null } })).toMatch(/^users\/shared\//);
  });

  it("still finds files uploaded before host folders", () => {
    expect(ownImageKey(`${BASE}/games/g1/scenes/s1/background.webp`, BASE)).toBe("games/g1/scenes/s1/background.webp");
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
