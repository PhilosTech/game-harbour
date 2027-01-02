import { twistNarrationId } from "./room-add-ons";
import type { RoomState, StoryLogEntry } from "./room-events";
import { findSceneGameData, transitionNarrationId } from "./room-game";

/**
 * Consequences the host has shown at least once, in the order they happened. Clearing the screen or
 * starting a scene hides a text but keeps it here; only undoing the outcome takes it away.
 */
export function buildStoryLog(state: RoomState): StoryLogEntry[] {
  return state.journal.flatMap((entry) => {
    if ((entry.kind !== "outcome_applied" && entry.kind !== "twist_applied") || entry.undone) return [];
    const id =
      entry.kind === "twist_applied"
        ? twistNarrationId(entry.sceneKey)
        : transitionNarrationId(entry.sceneKey, entry.outcomeId);
    const shown = state.narrations.find((narration) => narration.narrationId === id);
    if (!shown) return [];
    const sceneOrder = findSceneGameData(state.game, entry.sceneKey)?.order ?? 0;
    return [{ id: entry.eventId, sceneOrder, textRu: shown.textRu, textEn: shown.textEn }];
  });
}
