import type { EditorGame } from "@/ecosystems/living-chronicles/types/editor-game";
import type { GameProblem } from "./check-game";
import { MIN_HEROES, MIN_TRAITS } from "./limits";
import { isReviewSection, SECTIONS, type SectionId } from "./sections";

/** "fix" = has an error, "open" = can be filled in now, "locked" = an earlier stage comes first. */
export type SectionStatus = "done" | "fix" | "open" | "locked";

export const isGameBuilt = (game: EditorGame): boolean => game.scenes.length > 0;

function isDone(id: SectionId, game: EditorGame): boolean {
  if (isGameBuilt(game)) return true;
  if (id === "details") return Boolean(game.titleRu || game.titleEn);
  if (id === "heroes") {
    return game.traits.length >= MIN_TRAITS && (game.isWithoutRoles || game.heroSlots.length >= MIN_HEROES);
  }
  return id === "settings" && game.dice.level !== null;
}

/** `isAiSkipped`: the host writes the scenes by hand. */
export function sectionStates(
  game: EditorGame,
  problems: GameProblem[],
  isAiSkipped: boolean,
): Record<SectionId, SectionStatus> {
  const hasOwnContent =
    game.gameState.variables.length + game.gameState.endings.length + game.dice.skills.length > 0;
  let isPathOpen = true;
  const entries = SECTIONS.map((id): [SectionId, SectionStatus] => {
    const hasError = problems.some((item) => item.section === id && item.severity === "error");
    const isDoneNow = isDone(id, game);
    const isReachable = isPathOpen || isGameBuilt(game) || (isReviewSection(id) && (isAiSkipped || hasOwnContent));
    // The review blocks do not wait for each other.
    if (!isReviewSection(id)) isPathOpen = isPathOpen && isDoneNow && !hasError;
    if (hasError) return [id, "fix"];
    if (!isReachable) return [id, "locked"];
    return [id, isDoneNow ? "done" : "open"];
  });
  return Object.fromEntries(entries) as Record<SectionId, SectionStatus>;
}

/** Where the host should go: an error first, then the first unfinished stage; null = all done. */
export function nextSection(states: Record<SectionId, SectionStatus>): SectionId | null {
  return SECTIONS.find((id) => states[id] === "fix") ?? SECTIONS.find((id) => states[id] === "open") ?? null;
}
