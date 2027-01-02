"use client";

import { SKILL_DIE_SIDES } from "@/ecosystems/living-chronicles/game-state";
import { useHostConsole } from "@/ecosystems/living-chronicles/components/console/console-context";
import { boundRollerId, previewRoll, sortRollers } from "@/ecosystems/living-chronicles/lib/console/console-dice";
import type { ConsoleTask } from "@/ecosystems/living-chronicles/lib/console/console-tasks";
import type { HostAction, TaskRollSetup } from "@/session-engine/room-host-action-schema";
import { buildTaskRollDraft } from "@/session-engine/room-task-roll";
import type { RollControls } from "./use-roll-helper";

/** The conditions of a task's roll. They live in the room, so a reload keeps them and the player's choice uses them. */
export function useTaskRoll(item: ConsoleTask, standInId: string | null) {
  const { room, scene, locale, run } = useHostConsole();
  const sceneKey = scene?.scene.sceneKey ?? "";
  const [first] = item.ways;
  const saved = room.taskSetups[item.id];
  const ownerId = boundRollerId(first, room);
  const playerId =
    saved?.playerId ??
    item.lastRoll?.check.playerId ??
    ownerId ??
    standInId ??
    sortRollers(room.players, room.game, first?.requiredTag ?? null, first?.traitKey)[0]?.id ??
    null;

  const setup: TaskRollSetup | null = playerId
    ? (saved ?? {
        playerId,
        isGroupRoll: false,
        helperPlayerIds: [],
        weaknessActive: false,
        help: false,
        hindrance: false,
        locale: locale === "en" ? "en" : "ru",
      })
    : null;
  const buildPrepare = (patch: Partial<TaskRollSetup> = {}): HostAction | null =>
    setup ? { type: "task_prepared", taskId: item.id, setup: { ...setup, ...patch } } : null;
  const update = (patch: Partial<TaskRollSetup>) => {
    const action = buildPrepare(patch);
    if (action) void run(action);
  };

  const ways = setup
    ? item.ways.map((way) => {
        const draft = buildTaskRollDraft(room, sceneKey, way, setup);
        return { way, draft, preview: previewRoll(room, draft) };
      })
    : [];
  const helperIds = setup?.helperPlayerIds.filter((id) => id !== playerId) ?? [];

  const controls: RollControls = {
    check: first,
    playerId,
    isSkill: item.ways.some((way) => way.die === SKILL_DIE_SIDES),
    isGroupRoll: setup?.isGroupRoll ?? false,
    helperIds,
    weaknessActive: setup?.weaknessActive ?? false,
    traitKey: first?.traitKey ?? null,
    preview: ways[0]?.preview ?? null,
    hasBoundRoller: ownerId !== null,
    setPlayerId: (id) => update({ playerId: id, helperPlayerIds: helperIds.filter((helperId) => helperId !== id) }),
    setGroupRoll: (isGroupRoll) => update({ isGroupRoll }),
    toggleHelper: (id) =>
      update({ helperPlayerIds: helperIds.includes(id) ? helperIds.filter((item) => item !== id) : [...helperIds, id] }),
    setWeaknessActive: (weaknessActive) => update({ weaknessActive }),
  };

  return {
    setup,
    ways,
    controls,
    isUnclaimedRole: Boolean(first?.heroSlotId) && ownerId === null,
    /** Null when the room already knows the conditions. */
    prepare: saved ? null : buildPrepare(),
    update,
  };
}

export type TaskRollState = ReturnType<typeof useTaskRoll>;
