import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { NarrationKind, RoomState } from "@/session-engine/room-events";
import type { RoomOutcomeDefinition } from "@/session-engine/room-game";
import type { HostAction } from "@/session-engine/room-host-action-schema";
import type { SessionSceneData } from "@/types/session-scene";

/** Null when the scene has nothing to show to players. */
export function buildSceneStartedAction(scene: SessionSceneData, locale: string): HostAction | null {
  const text = pickLocalizedGameText(locale, scene.contentRu, scene.contentEn).trim();
  const hasContent =
    text.length > 0 ||
    Boolean(scene.imageUrl) ||
    scene.illustrations.length > 0 ||
    scene.tasks.some((task) => pickLocalizedGameText(locale, task.textRu, task.textEn).trim());
  if (!hasContent) return null;

  return {
    type: "scene_started",
    sceneKey: scene.sceneKey,
    sceneOrder: scene.order,
    text,
    imageUrl: scene.imageUrl ?? undefined,
  };
}

/** Stable ids so the same text is shown or hidden again instead of duplicated. */
export function narrationIdFor(kind: NarrationKind, ...parts: string[]): string {
  return [kind, ...parts].join(":");
}

export function buildNarrationAction(
  kind: NarrationKind,
  narrationId: string,
  textRu: string,
  textEn: string,
  visible: boolean,
): HostAction {
  return { type: "narration_visibility", narrationId, kind, textRu, textEn, visible };
}

export function transitionNarrationId(sceneKey: string, outcome: RoomOutcomeDefinition): string {
  return narrationIdFor("transition", sceneKey, outcome.id);
}

export function hasTransitionText(outcome: RoomOutcomeDefinition): boolean {
  return Boolean(outcome.textRu?.trim() || outcome.textEn?.trim());
}

export function buildTransitionAction(
  sceneKey: string,
  outcome: RoomOutcomeDefinition,
  visible: boolean,
): HostAction {
  return buildNarrationAction(
    "transition",
    transitionNarrationId(sceneKey, outcome),
    outcome.textRu ?? "",
    outcome.textEn ?? "",
    visible,
  );
}

/** The server does not auto-show transitions, so the console sends the narration itself. */
export function buildApplyOutcomeActions(
  sceneKey: string,
  outcome: RoomOutcomeDefinition,
  checkEventId: string | undefined,
  autoShowTransition: boolean,
): HostAction[] {
  const actions: HostAction[] = [
    { type: "outcome_applied", sceneKey, outcomeId: outcome.id, ...(checkEventId ? { checkEventId } : {}) },
  ];
  if (autoShowTransition && hasTransitionText(outcome)) {
    actions.push(buildTransitionAction(sceneKey, outcome, true));
  }
  return actions;
}

/** Hides scene text, tasks, pictures and narrations; the background stays. */
export function buildHideAllButBackground(room: RoomState): HostAction[] {
  const active = room.activeScene;
  const actions: HostAction[] = [];
  if (active?.textVisible) actions.push({ type: "scene_text_visibility", visible: false });
  for (const task of active?.visibleTasks ?? []) {
    actions.push({ type: "scene_task_visibility", taskId: task.id, text: task.text, visible: false });
  }
  for (const item of active?.visibleIllustrations ?? []) {
    actions.push({
      type: "scene_illustration_visibility",
      illustrationId: item.id,
      imageUrl: item.imageUrl,
      visible: false,
    });
  }
  for (const narration of room.narrations.filter((item) => item.visible)) {
    actions.push(
      buildNarrationAction(narration.kind, narration.narrationId, narration.textRu, narration.textEn, false),
    );
  }
  return actions;
}
