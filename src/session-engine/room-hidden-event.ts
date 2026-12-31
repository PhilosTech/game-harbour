import {
  HIDDEN_DIE_SIDES,
  matchHiddenRow,
  resolveDiceConfig,
  type HiddenRow,
} from "@/ecosystems/living-chronicles/game-state";
import type { JournalEntry, RoomState } from "./room-events";
import { findSceneGameData, type RoomGameData } from "./room-game";
import { planError, type PlanResult } from "./room-checks";

/** null when the feature is off or the scene has no table. */
export function findHiddenTable(game: RoomGameData, sceneKey: string): HiddenRow[] | null {
  if (!resolveDiceConfig(game.diceConfig ?? null, game.level)?.hiddenEvent) return null;
  const table = findSceneGameData(game, sceneKey)?.hiddenTable;
  return table?.length ? table : null;
}

/** Each roll of a row in the current run of the scene can be applied once; undo frees it. */
export function canApplyHiddenRow(journal: JournalEntry[], sceneKey: string, rowIndex: number): boolean {
  let open = 0;
  for (const entry of journal) {
    if (entry.kind === "scene_started") open = 0;
    else if (entry.kind === "hidden_rolled" && entry.sceneKey === sceneKey && entry.rowIndex === rowIndex) open += 1;
    else if (entry.kind === "hidden_applied" && entry.sceneKey === sceneKey && entry.rowIndex === rowIndex) {
      if (!entry.undone) open -= 1;
    }
  }
  return open > 0;
}

/** `rng` returns a float in [0, 1), like Math.random. */
export function planHiddenRoll(state: RoomState, sceneKey: string, rng: () => number): PlanResult {
  if (state.activeScene?.sceneKey !== sceneKey) return planError("Scene is not active");
  const table = findHiddenTable(state.game, sceneKey);
  if (!table) return planError("This scene has no hidden event");

  const value = Math.floor(rng() * HIDDEN_DIE_SIDES) + 1;
  return { ok: true, events: [{ type: "hidden_rolled", sceneKey, value, rowIndex: matchHiddenRow(table, value) }] };
}

/** Effects come from the template row, never from the client. */
export function planHiddenApply(state: RoomState, sceneKey: string, rowIndex: number): PlanResult {
  if (state.activeScene?.sceneKey !== sceneKey) return planError("Scene is not active");
  const row = findHiddenTable(state.game, sceneKey)?.[rowIndex];
  if (!row) return planError("Hidden event row not found");
  if (row.effects.length === 0) return planError("This hidden event has no effect to apply");
  if (!canApplyHiddenRow(state.journal, sceneKey, rowIndex)) return planError("Roll the hidden event first");

  return { ok: true, events: [{ type: "hidden_applied", sceneKey, rowIndex, effects: row.effects }] };
}
