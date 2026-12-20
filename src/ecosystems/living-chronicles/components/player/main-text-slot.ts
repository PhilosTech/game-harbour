import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { Narration, NarrationKind } from "@/session-engine/room-events";
import type { ActiveSceneState } from "@/types/scene-play-state";

export type MainTextKind = "scene" | NarrationKind;

export type MainTextItem = {
  id: string;
  kind: MainTextKind;
  text: string;
};

/**
 * Everything the host currently shows for the main text slot, in the order it
 * most likely appeared: scene text first, then narrations as the server stores them.
 */
export function collectMainTextItems(
  activeScene: ActiveSceneState | null,
  narrations: Narration[],
  locale: string,
): MainTextItem[] {
  const items: MainTextItem[] = [];
  if (activeScene?.textVisible && activeScene.text.trim() !== "") {
    items.push({
      id: `scene:${activeScene.sceneKey}`,
      kind: "scene",
      text: activeScene.text,
    });
  }
  for (const narration of narrations) {
    if (!narration.visible) continue;
    const text = pickLocalizedGameText(
      locale,
      narration.textRu,
      narration.textEn,
    );
    if (text === "") continue;
    items.push({ id: narration.narrationId, kind: narration.kind, text });
  }
  return items;
}

/**
 * Show order, oldest first: items still visible keep their place, newly shown
 * ones go on top. Hiding the top item reveals the previous one still shown.
 */
export function nextShownOrder(
  previousOrder: string[],
  visibleIds: string[],
): string[] {
  const visible = new Set(visibleIds);
  const kept = previousOrder.filter((id) => visible.has(id));
  const known = new Set(kept);
  return [...kept, ...visibleIds.filter((id) => !known.has(id))];
}
