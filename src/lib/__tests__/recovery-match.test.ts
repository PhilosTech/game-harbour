import { describe, expect, it } from "vitest";
import { compareHint, matchRecovery, scoreMatch } from "@/lib/recovery-match";

const facts = {
  username: "harbour_host",
  recoveryWord: "Зелёный чайник",
  gameTitles: ["Северный маяк", "Northern Light"],
};

describe("compareHint", () => {
  it("ignores case, punctuation and the letter yo", () => {
    expect(compareHint("зеленый  ЧАЙНИК!", "Зелёный чайник")).toBe("match");
  });

  it("accepts up to two typos and partial text as close", () => {
    expect(compareHint("harbor_host", "harbour_host")).toBe("close");
    expect(compareHint("маяк", "Северный маяк")).toBe("close");
  });

  it("does not call very short answers close", () => {
    expect(compareHint("а", "Северный маяк")).toBe("differs");
  });

  it("tells an empty answer from a wrong one", () => {
    expect(compareHint("  ", "host")).toBe("empty");
    expect(compareHint("word", "")).toBe("differs");
  });
});

describe("matchRecovery", () => {
  it("finds the game by its title in either language", () => {
    const hints = { username: "", recoveryWord: "", game: "northern light" };
    expect(matchRecovery(hints, facts).game).toBe("match");
  });

  it("never matches a secret word that was not set", () => {
    const hints = { username: "", recoveryWord: "чайник", game: "" };
    const match = matchRecovery(hints, { ...facts, recoveryWord: null });
    expect(match.recoveryWord).toBe("differs");
    expect(scoreMatch(match)).toBe(0);
  });

  it("ranks the secret word above a username", () => {
    const empty = { username: "", recoveryWord: "", game: "" };
    const byWord = matchRecovery({ ...empty, recoveryWord: "зелёный чайник" }, facts);
    const byName = matchRecovery({ ...empty, username: "harbour_host" }, facts);
    expect(scoreMatch(byWord)).toBeGreaterThan(scoreMatch(byName));
  });
});
