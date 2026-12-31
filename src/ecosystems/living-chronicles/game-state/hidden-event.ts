import { HIDDEN_DIE_SIDES } from "./constants";
import type { HiddenRow } from "./types";

/** Index of the row the hidden d12 picked; null when the table has a gap there. */
export function matchHiddenRow(rows: HiddenRow[], value: number): number | null {
  const index = rows.findIndex((row) => value >= row.min && value <= row.max);
  return index === -1 ? null : index;
}

/** Rows must cover 1..12 once, in any order. */
export function coversHiddenDie(rows: Pick<HiddenRow, "min" | "max">[]): boolean {
  let next = 1;
  for (const row of [...rows].sort((a, b) => a.min - b.min)) {
    if (!Number.isInteger(row.max) || row.min !== next || row.max < row.min) return false;
    next = row.max + 1;
  }
  return next === HIDDEN_DIE_SIDES + 1;
}
