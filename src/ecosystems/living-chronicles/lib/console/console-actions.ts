import type { Echo } from "@/ecosystems/living-chronicles/add-ons/types";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import type { NarrationKind, RoomState } from "@/session-engine/room-events";
import {
  transitionNarrationId as engineTransitionNarrationId,
  type RoomOutcomeDefinition,
} from "@/session-engine/room-game";
import type { HostAction } from "@/session-engine/room-host-action-schema";
import type { SessionSceneData } from "@/types/session-scene";
import type { ConsoleTask } from "./console-tasks";

/** Null when the scene has nothing to show to players. `echoes` are fixed here: later changes do not rewrite the text. */
export function buildSceneStartedAction(scene: SessionSceneData, locale: string, echoes: Echo[] = []): HostAction | null {
  const text = [
    pickLocalizedGameText(locale, scene.contentRu, scene.contentEn),
    ...echoes.map((echo) => pickLocalizedGameText(locale, echo.textRu, echo.textEn)),
  ]
    .map((part) => part.trim())
    .filter(Boolean)
    .join("\n\n");
  const hasContent =
    text.length > 0 ||
    Boolean(scene.imageUrl) ||
    scene.illustrations.some((item) => item.imageUrl) ||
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
  return engineTransitionNarrationId(sceneKey, outcome.id);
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

/** The server shows the transition itself when the host has auto-show on. */
export function buildApplyOutcomeAction(
  sceneKey: string,
  outcome: RoomOutcomeDefinition,
  checkEventId: string | undefined,
): HostAction {
  return { type: "outcome_applied", sceneKey, outcomeId: outcome.id, ...(checkEventId ? { checkEventId } : {}) };
}

/** Ways or named decisions of a task, in the order players see them. */
export function listTaskChoices({ ways, groups }: ConsoleTask, locale: string): { id: string; label: string }[] {
  const choices = ways.length > 0 ? ways : groups.flatMap((group) => group.outcomes);
  return choices
    .map(({ id, labelRu, labelEn }) => ({ id, label: pickLocalizedGameText(locale, labelRu ?? "", labelEn ?? "").trim() }))
    // A way is always offered, or its roll could never be made from the phone.
    .flatMap((choice, index) =>
      choice.label ? [choice] : ways.length > 0 ? [{ ...choice, label: ways.length > 1 ? `${index + 1}` : "" }] : [],
    )
    .slice(0, 8);
}

/** Players see the task with the ways or options they can choose from; null when it has no text. */
export function buildTaskVisibilityAction(item: ConsoleTask, visible: boolean, locale: string): HostAction | null {
  const { task } = item;
  const text = task ? pickLocalizedGameText(locale, task.textRu, task.textEn).trim() : "";
  if (!task || !text) return null;
  const choices = listTaskChoices(item, locale);
  return {
    type: "scene_task_visibility",
    taskId: task.id,
    text,
    visible,
    ...(choices.length > 0 ? { options: choices.map((choice) => choice.label) } : {}),
    ...(item.ways.length > 0 ? { optionIds: choices.map((choice) => choice.id) } : {}),
    heroSlotId: task.heroSlotId,
  };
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
