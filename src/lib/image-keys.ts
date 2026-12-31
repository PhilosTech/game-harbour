/** Every uploaded game image lives under this prefix; nothing outside it is ever deleted. */
export const GAME_IMAGES_PREFIX = "games/";

/** Same pattern as in `loadReferencedImageKeys` SQL. */
const IMAGE_KEY_PATTERN = /games\/[A-Za-z0-9._/-]+/;

export const UNUSED_IMAGE_GRACE_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

export type ImageKind = "background" | "illustration";

type ImageKeyInput = {
  game: { id: string; slug: string };
  sceneId: string;
  kind: ImageKind;
  extension: string;
};

/** A new key for every upload: a file is never overwritten, so browsers cannot show a cached old picture. */
export function buildImageKey({ game, sceneId, kind, extension }: ImageKeyInput): string {
  return `${GAME_IMAGES_PREFIX}${game.slug}_${game.id}/scenes/${sceneId}/${kind}-${crypto.randomUUID()}.${extension}`;
}

/** Finds the key in any address, whatever the public host: used to decide what must be kept. */
export function findImageKey(url: string | null | undefined): string | null {
  return url?.match(IMAGE_KEY_PATTERN)?.[0] ?? null;
}

/** The key only when the address points at our own storage: used to decide what may be copied or deleted. */
export function ownImageKey(url: string | null | undefined, publicBase: string): string | null {
  if (!url || !publicBase) return null;
  const prefix = `${publicBase.replace(/\/$/, "")}/`;
  const key = url.startsWith(prefix) ? url.slice(prefix.length) : "";
  return findImageKey(key) === key ? key : null;
}

export type StoredObject = { key: string; lastModified: Date | undefined };

/** Files old enough to be neither a fresh upload nor an unsaved edit, and used nowhere. */
export function selectUnusedKeys(objects: StoredObject[], referenced: ReadonlySet<string>, now: Date): string[] {
  const newest = now.getTime() - UNUSED_IMAGE_GRACE_DAYS * DAY_MS;
  return objects
    .filter(({ key, lastModified }) => lastModified && lastModified.getTime() < newest && !referenced.has(key))
    .map(({ key }) => key);
}
