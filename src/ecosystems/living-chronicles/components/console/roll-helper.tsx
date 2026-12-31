"use client";

import { useTranslations } from "next-intl";
import { useRollHelper } from "@/ecosystems/living-chronicles/hooks/use-roll-helper";
import { traitLabelFor } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { useHostConsole } from "./console-context";
import { buttonClass, panelClass, primaryButtonClass } from "./console-styles";
import { DicePlanControls } from "./dice-plan-controls";
import { FreeCheckFields } from "./free-check-fields";
import { PendingRoll } from "./pending-roll";
import { RollParticipants } from "./roll-participants";
import { RollPreviewLine } from "./roll-preview-line";
import { RollResults } from "./roll-result";
import { RollerSelect } from "./roller-select";

/** A check the script does not have; the host decides what follows. */
export function RollHelper() {
  const t = useTranslations("hostConsole.roll");
  const { scene, room } = useHostConsole();
  if (!scene || room.players.length === 0) return null;
  return (
    <details className={panelClass}>
      <summary className="flex min-h-11 cursor-pointer items-center font-semibold">{t("title")}</summary>
      <p className="text-sm text-muted">{t("freeHint")}</p>
      <FreeRollForm key={scene.scene.sceneKey} sceneKey={scene.scene.sceneKey} />
    </details>
  );
}

function FreeRollForm({ sceneKey }: { sceneKey: string }) {
  const t = useTranslations("hostConsole.roll");
  const { room, locale, run, isBusy } = useHostConsole();
  const helper = useRollHelper(room, sceneKey, []);
  const pending = room.pendingCheck;
  const isDisabled = isBusy || !helper.playerId || pending !== null;

  const send = (rolledByHost: boolean) => {
    const draft = helper.buildDraft(traitLabelFor(helper.traitKey, room.game, room.lobby, locale), rolledByHost);
    if (draft) void run({ type: "check_requested", request: draft });
  };

  return (
    <div className="space-y-3">
      {pending && pending.checkId === null ? <PendingRoll request={pending} /> : null}
      <FreeCheckFields helper={helper} />
      <RollerSelect helper={helper} />
      <RollParticipants helper={helper} />
      <DicePlanControls helper={helper} />
      <RollPreviewLine helper={helper} />
      <div className="flex flex-wrap gap-2">
        <button type="button" className={primaryButtonClass} disabled={isDisabled} onClick={() => send(false)}>
          {t("request")}
        </button>
        <button type="button" className={buttonClass} disabled={isDisabled} onClick={() => send(true)}>
          {t("rollForPlayer")}
        </button>
      </div>
      <RollResults />
    </div>
  );
}
