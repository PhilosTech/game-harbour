export type MatchLevel = "match" | "close" | "differs" | "empty";

export type RecoveryHints = {
  username: string;
  recoveryWord: string;
  game: string;
};

export type RecoveryFacts = {
  username: string;
  recoveryWord: string | null;
  gameTitles: string[];
};

export type RecoveryMatch = Record<keyof RecoveryHints, MatchLevel>;

const MAX_TYPOS = 2;
/** Shorter texts would be "close" to almost anything. */
const MIN_LENGTH_FOR_CLOSE = 4;

export function normalizeHint(text: string): string {
  return text
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function countTypos(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    previous = current;
  }
  return previous[b.length];
}

export function compareHint(hint: string, fact: string): MatchLevel {
  const a = normalizeHint(hint);
  const b = normalizeHint(fact);
  if (!a) return "empty";
  if (a === b) return "match";
  if (Math.min(a.length, b.length) < MIN_LENGTH_FOR_CLOSE) return "differs";
  return a.includes(b) || b.includes(a) || countTypos(a, b) <= MAX_TYPOS
    ? "close"
    : "differs";
}

function best(levels: MatchLevel[]): MatchLevel {
  const order: MatchLevel[] = ["match", "close", "differs"];
  return order.find((level) => levels.includes(level)) ?? "differs";
}

export function matchRecovery(
  hints: RecoveryHints,
  facts: RecoveryFacts,
): RecoveryMatch {
  return {
    username: compareHint(hints.username, facts.username),
    recoveryWord: compareHint(hints.recoveryWord, facts.recoveryWord ?? ""),
    game: normalizeHint(hints.game)
      ? best(facts.gameTitles.map((title) => compareHint(hints.game, title)))
      : "empty",
  };
}

const POINTS: Record<MatchLevel, number> = {
  match: 2,
  close: 1,
  differs: 0,
  empty: 0,
};

/** The secret word weighs more: a login and a game title may be known to others. */
export function scoreMatch({ username, recoveryWord, game }: RecoveryMatch): number {
  return POINTS[username] + POINTS[recoveryWord] * 2 + POINTS[game];
}
