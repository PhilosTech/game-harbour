import type { FocusHeroes } from "@/ecosystems/living-chronicles/types/game-state-dto";

/** The most heroes that may get a named task in one scene. AUTO always leaves somebody free from three heroes up. */
export function maxFocusHeroes(focus: FocusHeroes, heroCount: number): number {
  switch (focus) {
    case "AUTO":
      return Math.max(1, Math.round((heroCount * 2) / 3));
    case "ONE":
      return 1;
    case "FEW":
      return Math.min(3, heroCount);
    case "MOST":
    case "ALL":
      return heroCount;
  }
}

/** Only these settings promise that nobody waits two scenes in a row. */
export function isEveryoneBusy(focus: FocusHeroes): boolean {
  return focus === "MOST" || focus === "ALL";
}
