import { db } from "@/lib/db";
import {
  buildImageKey,
  findImageKey,
  GAME_IMAGES_PREFIX,
  ownImageKey,
  selectUnusedKeys,
  type ImageKind,
} from "@/lib/image-keys";
import { copyObject, deleteObject, formatStorageErrorForLog, getPublicAssetUrl, listObjects } from "@/lib/storage";

const MAX_DELETIONS_PER_RUN = 500;
const DELETE_BATCH = 20;

const publicBase = () => getPublicAssetUrl("").replace(/\/$/, "");

/** Addresses of all scene pictures of a game or of one scene. */
export async function listSceneImageUrls(where: { gameId: string; id?: string }): Promise<string[]> {
  const scenes = await db.gameScene.findMany({
    where,
    select: { imageUrl: true, illustrations: { select: { imageUrl: true } } },
  });
  return scenes
    .flatMap((scene) => [scene.imageUrl, ...scene.illustrations.map((item) => item.imageUrl)])
    .filter((url): url is string => Boolean(url));
}

/** Everything still in use: games, their scenes and the events of played sessions. */
async function loadReferencedImageKeys(): Promise<Set<string>> {
  const [games, scenes, illustrations, events] = await Promise.all([
    db.gameTemplate.findMany({ where: { coverUrl: { not: null } }, select: { coverUrl: true } }),
    db.gameScene.findMany({ where: { imageUrl: { not: null } }, select: { imageUrl: true } }),
    db.gameSceneIllustration.findMany({ where: { imageUrl: { not: null } }, select: { imageUrl: true } }),
    db.$queryRaw<{ key: string }[]>`
      SELECT DISTINCT (regexp_matches("payload"::text, 'games/[A-Za-z0-9._/-]+', 'g'))[1] AS "key"
      FROM "SessionEvent"
      WHERE "payload"::text LIKE '%games/%'`,
  ]);
  const urls = [...games.map((game) => game.coverUrl), ...[...scenes, ...illustrations].map((row) => row.imageUrl)];
  const keys = urls.map(findImageKey).filter((key): key is string => key !== null);
  return new Set([...keys, ...events.map((event) => event.key)]);
}

async function deleteKeys(keys: string[]): Promise<number> {
  let deleted = 0;
  for (let start = 0; start < keys.length; start += DELETE_BATCH) {
    const results = await Promise.allSettled(keys.slice(start, start + DELETE_BATCH).map(deleteObject));
    for (const result of results) {
      if (result.status === "fulfilled") deleted += 1;
      else console.error("[game-images] delete failed:", formatStorageErrorForLog(result.reason));
    }
  }
  return deleted;
}

/**
 * Call after the change is saved. Files used by another game or a played session stay.
 * Never throws: the save has already succeeded, and the daily clean-up retries.
 */
export async function deleteReleasedImages(urls: string[]): Promise<void> {
  const base = publicBase();
  const keys = [...new Set(urls.map((url) => ownImageKey(url, base)).filter((key): key is string => key !== null))];
  if (keys.length === 0) return;
  try {
    const referenced = await loadReferencedImageKeys();
    await deleteKeys(keys.filter((key) => !referenced.has(key)));
  } catch (error) {
    console.error("[game-images] release failed:", formatStorageErrorForLog(error));
  }
}

async function copyImage(game: { id: string; slug: string }, sceneId: string, kind: ImageKind, url: string | null) {
  const source = ownImageKey(url, publicBase());
  if (!source) return null;
  try {
    const target = buildImageKey({ game, sceneId, kind, extension: source.split(".").pop() ?? "webp" });
    await copyObject(source, target);
    return getPublicAssetUrl(target);
  } catch (error) {
    console.error("[game-images] copy failed:", formatStorageErrorForLog(error));
    return null;
  }
}

/** Gives a cloned game its own files. A failed copy keeps the shared address, which is safe: shared files are not deleted. */
export async function copyGameImages(game: { id: string; slug: string }): Promise<void> {
  const scenes = await db.gameScene.findMany({
    where: { gameId: game.id },
    select: { id: true, imageUrl: true, illustrations: { select: { id: true, imageUrl: true } } },
  });
  const copies = scenes.flatMap((scene) => [
    copyImage(game, scene.id, "background", scene.imageUrl).then(async (imageUrl) => {
      if (imageUrl) await db.gameScene.update({ where: { id: scene.id }, data: { imageUrl } });
    }),
    ...scene.illustrations.map((item) =>
      copyImage(game, scene.id, "illustration", item.imageUrl).then(async (imageUrl) => {
        if (imageUrl) await db.gameSceneIllustration.update({ where: { id: item.id }, data: { imageUrl } });
      }),
    ),
  ]);
  await Promise.all(copies);
}

export type ImageCleanupResult = { stored: number; unused: number; deleted: number };

export async function cleanUpImages(now = new Date()): Promise<ImageCleanupResult> {
  // Files first, references second: a picture saved in between is seen as used.
  const objects = await listObjects(GAME_IMAGES_PREFIX);
  const referenced = await loadReferencedImageKeys();
  if (objects.length > 0 && !objects.some(({ key }) => referenced.has(key))) {
    throw new Error("No stored image is used by this database; it may belong to another one, nothing was deleted");
  }
  const unused = selectUnusedKeys(objects, referenced, now);
  const deleted = await deleteKeys(unused.slice(0, MAX_DELETIONS_PER_RUN));
  return { stored: objects.length, unused: unused.length, deleted };
}
