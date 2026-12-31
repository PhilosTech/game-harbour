type SyncHandlers<Row> = {
  remove: (ids: string[]) => Promise<unknown>;
  update: (id: string, row: Row, index: number) => Promise<unknown>;
  create: (row: Row, index: number) => Promise<unknown>;
};

/**
 * Upserts an ordered list by id so ids (and links to them) survive saves.
 * Rows whose id is not among `existingIds` are created; existing rows missing from `rows` are removed.
 * Runs sequentially: callers pass a transaction client, which does not allow parallel queries.
 */
export async function syncById<Row extends { id?: string }>(
  existingIds: string[],
  rows: Row[],
  handlers: SyncHandlers<Row>,
): Promise<void> {
  const known = new Set(existingIds);
  const kept = new Set(rows.map((row) => row.id).filter((id): id is string => Boolean(id && known.has(id))));
  const removed = existingIds.filter((id) => !kept.has(id));

  if (removed.length > 0) await handlers.remove(removed);

  const updated = new Set<string>();
  for (const [index, row] of rows.entries()) {
    if (row.id && kept.has(row.id) && !updated.has(row.id)) {
      updated.add(row.id);
      await handlers.update(row.id, row, index);
    } else {
      await handlers.create(row, index);
    }
  }
}

/** Ids for rows that are deleted and written again: a known id is kept once, other rows get a new one. */
export function keepKnownIds(existingIds: string[], rows: { id?: string }[]): (string | undefined)[] {
  const free = new Set(existingIds);
  return rows.map((row) => (row.id && free.delete(row.id) ? row.id : undefined));
}
