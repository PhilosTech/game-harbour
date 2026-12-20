import type { CheckDefinition, CheckRoll, OutcomeDefinition } from "./types";

export type OutcomeCheck = Pick<CheckRoll, "group" | "success" | "natural">;

/**
 * Suggests the outcome in the check's group: SKILL by success/failure, SCALE by the
 * die's range. First match by order wins; a free check (no group) gets no suggestion.
 */
export function matchOutcome(outcomes: OutcomeDefinition[], check: OutcomeCheck): OutcomeDefinition | null {
  if (check.group === null) return null;

  const candidates = outcomes
    .filter((outcome) => outcome.group === check.group && outcome.match !== null)
    .sort((a, b) => a.order - b.order);

  for (const outcome of candidates) {
    const match = outcome.match;
    if (!match) continue;
    if ("result" in match) {
      if (check.success === null) continue;
      if ((match.result === "success") === check.success) return outcome;
      continue;
    }
    if (check.natural >= match.min && check.natural <= match.max) return outcome;
  }
  return null;
}

/** A check bound to a hero; its group may be missing from a session, so it can be handed over or skipped. */
export function isRoleCheck(check: Pick<CheckDefinition, "heroSlotId">): boolean {
  return check.heroSlotId !== null;
}

/** Role checks whose hero nobody took in this session: the console offers "hand to another hero" or "skip". */
export function findUnclaimedRoleChecks<T extends Pick<CheckDefinition, "heroSlotId">>(
  checks: T[],
  claimedHeroSlotIds: Iterable<string>,
): T[] {
  const claimed = new Set(claimedHeroSlotIds);
  return checks.filter((check) => check.heroSlotId !== null && !claimed.has(check.heroSlotId));
}
