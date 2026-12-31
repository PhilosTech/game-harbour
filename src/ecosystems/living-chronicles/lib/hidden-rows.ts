import { HIDDEN_DIE_SIDES, type HiddenRow } from "@/ecosystems/living-chronicles/game-state";

const emptyRow = (min: number, max: number): HiddenRow => ({ min, max, textRu: "", textEn: "", effects: [] });

/** A new table: three equal rows covering the whole die. */
export function defaultHiddenRows(): HiddenRow[] {
  return [emptyRow(1, 4), emptyRow(5, 8), emptyRow(9, HIDDEN_DIE_SIDES)];
}

/** Takes the free faces after the last row; in a full table splits the widest row. */
export function addHiddenRow(rows: HiddenRow[]): HiddenRow[] {
  const last = Math.max(0, ...rows.map((row) => row.max));
  if (last < HIDDEN_DIE_SIDES) return [...rows, emptyRow(last + 1, HIDDEN_DIE_SIDES)];

  const widths = rows.map((row) => row.max - row.min);
  const index = widths.indexOf(Math.max(...widths));
  const row = rows[index];
  if (!row || row.max <= row.min) return rows;
  const middle = Math.floor((row.min + row.max) / 2);
  return [...rows.slice(0, index), { ...row, max: middle }, emptyRow(middle + 1, row.max), ...rows.slice(index + 1)];
}
