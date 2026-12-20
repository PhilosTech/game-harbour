"use client";

import { useTranslations } from "next-intl";
import { applyEffects } from "@/ecosystems/living-chronicles/game-state";
import { buildApplyOutcomeActions } from "@/ecosystems/living-chronicles/lib/console/console-actions";
import {
  findGroupRollEventId,
  findSuggestedOutcome,
  type OutcomeGroup,
} from "@/ecosystems/living-chronicles/lib/console/console-scene";
import { AppliedOutcomeCard } from "./applied-outcome-card";
import { useHostConsole } from "./console-context";
import { buttonClass } from "./console-styles";
import { OutcomeOption } from "./outcome-option";

/** One fork of the scene: pick exactly one outcome, then read and show its transition. */
export function OutcomeGroupBlock({ group }: { group: OutcomeGroup }) {
  const t = useTranslations("hostConsole.outcomes");
  const { room, scene, run, isBusy, skippedGroups, toggleSkippedGroup } = useHostConsole();
  if (!scene) return null;

  const isSkipped = skippedGroups.has(group.group);
  const suggestedId = findSuggestedOutcome(scene)?.outcome.id ?? null;
  const applied = group.applied ? group.outcomes.find((item) => item.id === group.applied?.outcomeId) : undefined;

  return (
    <div role="group" aria-labelledby={`outcome-group-${group.group}`} className="space-y-2 border-t border-border pt-3 first:border-0 first:pt-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={`outcome-group-${group.group}`} className="font-mono text-sm text-muted">
          {group.group}
        </h3>
        {!group.applied ? (
          <button type="button" className={`${buttonClass} text-xs`} onClick={() => toggleSkippedGroup(group.group)}>
            {isSkipped ? t("unskip") : t("skip")}
          </button>
        ) : null}
      </div>

      {group.applied && applied ? (
        <AppliedOutcomeCard outcome={applied} eventId={group.applied.eventId} />
      ) : isSkipped ? (
        <p className="text-sm text-muted">{t("skipped")}</p>
      ) : (
        <ul className="space-y-2">
          {group.outcomes.map((outcome) => (
            <li key={outcome.id}>
              <OutcomeOption
                outcome={outcome}
                isSuggested={outcome.id === suggestedId}
                atLimit={applyEffects(room.variables, outcome.effects, room.game.variables).atLimit}
                disabled={isBusy}
                onApply={() =>
                  void run(
                    ...buildApplyOutcomeActions(
                      scene.scene.sceneKey,
                      outcome,
                      findGroupRollEventId(scene, group.group),
                      room.autoShowTransition,
                    ),
                  )
                }
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
