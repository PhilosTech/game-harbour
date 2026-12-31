import { slugify } from "@/lib/slugify";

/** Game images live only here ("games/" holds uploads made before host folders); nothing outside is ever deleted. */
export const GAME_IMAGE_PREFIXES = ["users/", "games/"];

/** Same pattern as in `loadReferencedImageKeys` SQL. */
const IMAGE_KEY_PATTERN = /(?:users|games)\/[A-Za-z0-9._/-]+/;

export const UNUSED_IMAGE_GRACE_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

export type ImageKind = "background" | "illustration";

export type ImageGame = {
  id: string;
  slug: string;
  /** null for a built-in game without a host. */
  host: { id: string; displayName: string | null } | null;
};

type ImageKeyInput = {
  game: ImageGame;
  sceneId: string;
  kind: ImageKind;
  extension: string;
};

/** The address is public, so the folder shows the display name, never the login. */
function hostFolder(host: ImageGame["host"]): string {
  return host ? `${slugify(host.displayName ?? "") || "host"}_${host.id}` : "shared";
}

/** A new key for every upload: a file is never overwritten, so browsers cannot show a cached old picture. */
export function buildImageKey({ game, sceneId, kind, extension }: ImageKeyInput): string {
  return `users/${hostFolder(game.host)}/${game.slug}_${game.id}/scenes/${sceneId}/${kind}-${crypto.randomUUID()}.${extension}`;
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
