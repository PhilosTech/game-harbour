"use client";

import { applyEffects } from "@/ecosystems/living-chronicles/game-state";
import { buildApplyOutcomeAction } from "@/ecosystems/living-chronicles/lib/console/console-actions";
import { findGroupRollEventId, type OutcomeGroup } from "@/ecosystems/living-chronicles/lib/console/console-scene";
import { useHostConsole } from "./console-context";
import { OutcomeOption } from "./outcome-option";

type TaskOutcomesProps = {
  title: string;
  groups: OutcomeGroup[];
  suggestedId?: string | null;
};

/** Outcomes the host applies by hand: a group decision, or a correction after an undone roll. */
export function TaskOutcomes({ title, groups, suggestedId = null }: TaskOutcomesProps) {
  const { room, scene, run, isBusy } = useHostConsole();
  if (!scene) return null;

  return (
    <div className="space-y-2">
      <p className="text-sm text-muted">{title}</p>
      <ul className="space-y-2">
        {groups.flatMap((group) =>
          group.outcomes.map((outcome) => (
            <li key={outcome.id}>
              <OutcomeOption
                outcome={outcome}
                isSuggested={outcome.id === suggestedId}
                atLimit={applyEffects(room.variables, outcome.effects, room.game.variables).atLimit}
                disabled={isBusy}
                onApply={() =>
                  void run(
                    buildApplyOutcomeAction(scene.scene.sceneKey, outcome, findGroupRollEventId(scene, group.group)),
                  )
                }
              />
            </li>
          )),
        )}
      </ul>
    </div>
  );
}
