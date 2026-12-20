import { SceneType } from "@prisma/client";
import type { CheckRoll } from "@/ecosystems/living-chronicles/game-state";
import type { AppliedOutcome, RoomState } from "@/session-engine/room-events";
import {
  findSceneGameData,
  type RoomOutcomeDefinition,
  type RoomSceneGameData,
} from "@/session-engine/room-game";
import type { SessionSceneData } from "@/types/session-scene";

export type OutcomeGroup = {
  group: string;
  outcomes: RoomOutcomeDefinition[];
  applied: AppliedOutcome | null;
};

export type SceneCheckRoll = { eventId: string; check: CheckRoll };

export type ConsoleScene = {
  scene: SessionSceneData;
  game: RoomSceneGameData | null;
  outcomeGroups: OutcomeGroup[];
  /** Rolls made in this scene, oldest first. */
  rolls: SceneCheckRoll[];
  nextScene: SessionSceneData | null;
  /** No playable scene after this one: the finale is resolved here. */
  isFinalScene: boolean;
};

export type NowStepId = "read" | "tasks" | "checks" | "outcome" | "next";

export type NowStep = { id: NowStepId; done: boolean };

function groupOutcomes(
  outcomes: RoomOutcomeDefinition[],
  applied: AppliedOutcome[],
  sceneKey: string,
): OutcomeGroup[] {
  const groups = new Map<string, RoomOutcomeDefinition[]>();
  for (const outcome of [...outcomes].sort((a, b) => a.order - b.order)) {
    groups.set(outcome.group, [...(groups.get(outcome.group) ?? []), outcome]);
  }
  return [...groups.entries()].map(([group, items]) => ({
    group,
    outcomes: items,
    applied: applied.find((item) => item.sceneKey === sceneKey && item.group === group) ?? null,
  }));
}

export function buildConsoleScene(room: RoomState, scenes: SessionSceneData[]): ConsoleScene | null {
  const active = room.activeScene;
  if (!active) return null;
  const scene = scenes.find((item) => item.sceneKey === active.sceneKey);
  if (!scene) return null;

  const game = findSceneGameData(room.game, scene.sceneKey);
  const nextScene =
    scenes.find((item) => item.order > scene.order && item.type !== SceneType.NOTE) ?? null;
  const rolls = room.journal.flatMap((entry) =>
    entry.kind === "check_rolled" && entry.check.sceneKey === scene.sceneKey
      ? [{ eventId: entry.eventId, check: entry.check }]
      : [],
  );

  return {
    scene,
    game,
    outcomeGroups: groupOutcomes(game?.outcomes ?? [], room.appliedOutcomes, scene.sceneKey),
    rolls,
    nextScene,
    isFinalScene: nextScene === null,
  };
}

/** Guide steps for the active scene; nothing is blocked, the first undone step is highlighted. */
export function computeNowSteps(
  model: ConsoleScene,
  room: RoomState,
  skippedGroups: ReadonlySet<string>,
): NowStep[] {
  const active = room.activeScene;
  const rolledGroups = new Set(model.rolls.map((roll) => roll.check.group));
  const checks = model.game?.checks ?? [];
  const hasText = Boolean(model.scene.contentRu.trim() || model.scene.contentEn.trim());

  return [
    { id: "read", done: !hasText || Boolean(active?.textVisible) },
    { id: "tasks", done: model.scene.tasks.length === 0 || (active?.visibleTasks.length ?? 0) > 0 },
    {
      id: "checks",
      done: checks.every((check) => rolledGroups.has(check.group) || skippedGroups.has(check.group)),
    },
    {
      id: "outcome",
      done: model.outcomeGroups.every((group) => group.applied !== null || skippedGroups.has(group.group)),
    },
    { id: "next", done: false },
  ];
}

/** The last roll's suggestion, if its group is still open. */
export function findSuggestedOutcome(model: ConsoleScene): { outcome: RoomOutcomeDefinition; checkEventId: string } | null {
  for (const roll of [...model.rolls].reverse()) {
    const suggestedId = roll.check.suggestedOutcomeId;
    if (!suggestedId) continue;
    const group = model.outcomeGroups.find((item) => item.group === roll.check.group);
    if (!group || group.applied) continue;
    const outcome = group.outcomes.find((item) => item.id === suggestedId);
    if (outcome) return { outcome, checkEventId: roll.eventId };
  }
  return null;
}

/** Latest roll of the outcome's group in this scene, linked into outcome_applied. */
export function findGroupRollEventId(model: ConsoleScene, group: string): string | undefined {
  return [...model.rolls].reverse().find((roll) => roll.check.group === group)?.eventId;
}
