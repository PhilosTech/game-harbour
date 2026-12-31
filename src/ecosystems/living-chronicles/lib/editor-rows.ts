type SceneImages = { imageUrl: string | null; illustrations: { imageUrl: string | null }[] };

/** Uploaded pictures only; empty slots from generation do not count. */
export function countSceneImages({ imageUrl, illustrations }: SceneImages): number {
  return [imageUrl, ...illustrations.map((item) => item.imageUrl)].filter(Boolean).length;
}

/** Languages a game or scene uses; one input per enabled language. */
export type Languages = { ru: boolean; en: boolean };

export type SceneTaskRow = { clientId: string; key: string; textRu: string; textEn: string; heroSlotId: string | null };

export type IllustrationRow = { clientId: string; imageUrl: string; labelRu: string; labelEn: string };

/** Editor row: `id` is absent until saved; `clientId` is the stable React key (the server ignores it). */
export type EditorRow<T extends { id: string }> = Omit<T, "id"> & { id?: string; clientId: string };

export function toEditorRows<T extends { id: string }>(items: T[]): EditorRow<T>[] {
  return items.map((item) => ({ ...item, clientId: item.id }));
}

export function newClientId(): string {
  return crypto.randomUUID();
}

export function replaceAt<T>(items: T[], index: number, item: T): T[] {
  return items.map((current, currentIndex) => (currentIndex === index ? item : current));
}

export function removeAt<T>(items: T[], index: number): T[] {
  return items.filter((_, currentIndex) => currentIndex !== index);
}

export function moveAt<T>(items: T[], index: number, offset: -1 | 1): T[] {
  const target = index + offset;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** `base`, or `base_2`, `base_3`... if taken. */
export function uniqueKey(base: string, taken: Iterable<string>): string {
  const used = new Set(taken);
  let candidate = base;
  for (let suffix = 2; used.has(candidate); suffix += 1) candidate = `${base}_${suffix}`;
  return candidate;
}
