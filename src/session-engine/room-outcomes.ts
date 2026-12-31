import { linkedGroups } from "@/ecosystems/living-chronicles/game-state";
import type { RoomEventPayload, RoomState } from "./room-events";
import { findSceneGameData, transitionNarrationId, type RoomOutcomeDefinition } from "./room-game";

/** True when this group, or another way of the same task, already has an outcome. */
export function isGroupSettled(state: RoomState, sceneKey: string, group: string): boolean {
  const groups = linkedGroups(findSceneGameData(state.game, sceneKey)?.checks ?? [], group);
  return state.appliedOutcomes.some((applied) => applied.sceneKey === sceneKey && groups.includes(applied.group));
}

/** The outcome with its template data copied in, plus its transition when the host shows them automatically. */
export function buildOutcomeEvents(
  state: RoomState,
  sceneKey: string,
  outcome: RoomOutcomeDefinition,
  checkEventId?: string,
): RoomEventPayload[] {
  const applied: RoomEventPayload = {
    type: "outcome_applied",
    sceneKey,
    outcomeId: outcome.id,
    group: outcome.group,
    labelRu: outcome.labelRu,
    labelEn: outcome.labelEn,
    effects: outcome.effects,
    ...(checkEventId ? { checkEventId } : {}),
  };
  const hasTransition = Boolean(outcome.textRu?.trim() || outcome.textEn?.trim());
  if (!state.autoShowTransition || !hasTransition) return [applied];
  return [
    applied,
    {
      type: "narration_visibility",
      narrationId: transitionNarrationId(sceneKey, outcome.id),
      kind: "transition",
      textRu: outcome.textRu ?? "",
      textEn: outcome.textEn ?? "",
      visible: true,
    },
  ];
}

/** An outcome applied by a roll learns the roll's event id only once the roll is stored. */
export function linkToRoll(event: RoomEventPayload, rollEventId: string | null): RoomEventPayload {
  return event.type === "outcome_applied" && !event.checkEventId && rollEventId
    ? { ...event, checkEventId: rollEventId }
    : event;
}
