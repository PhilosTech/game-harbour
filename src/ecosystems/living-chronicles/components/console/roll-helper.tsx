"use client";

import { ChevronMark } from "@/components/shared/chevron-mark";
import { useTranslations } from "next-intl";
import { useRollHelper } from "@/ecosystems/living-chronicles/hooks/use-roll-helper";
import { traitLabelFor } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { useHostConsole } from "./console-context";
import { buttonClass, primaryButtonClass, summaryClass } from "./console-styles";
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
  const tTasks = useTranslations("hostConsole.tasks");
  const { scene, room } = useHostConsole();
  if (!scene || room.players.length === 0) return null;
  return (
    <details className="rounded-2xl border border-border bg-card">
      <summary className="block cursor-pointer space-y-1 rounded-2xl p-4 hover:text-accent focus-visible:outline-2 focus-visible:outline-accent">
        <span className="flex items-start justify-between gap-3">
          <span className="font-semibold">{t("title")}</span>
          <span className="flex h-6 shrink-0 items-center gap-1.5 text-sm text-muted">
            <span className="in-[details[open]>summary]:hidden">{tTasks("open")}</span>
            <span className="hidden in-[details[open]>summary]:inline">{tTasks("close")}</span>
            <ChevronMark />
          </span>
        </span>
        <span className="block text-sm text-muted">{t("freeHint")}</span>
      </summary>
      <div className="px-4 pb-4">
        <FreeRollForm key={scene.scene.sceneKey} sceneKey={scene.scene.sceneKey} />
      </div>
    </details>
  );
}

function FreeRollForm({ sceneKey }: { sceneKey: string }) {
  const t = useTranslations("hostConsole.roll");
  const { room, locale, run, isBusy } = useHostConsole();
  const helper = useRollHelper(room, sceneKey);
  const pending = room.pendingCheck;
  const isDisabled = isBusy || !helper.playerId || pending !== null;

  const send = (rolledByHost: boolean) => {
    const draft = helper.buildDraft(traitLabelFor(helper.traitKey, room.game, room.lobby, locale), rolledByHost);
    if (draft) void run({ type: "check_requested", request: draft });
  };

  return (
    <div className="space-y-3">
      {pending && pending.checkId === null ? <PendingRoll request={pending} /> : null}
      <RollerSelect helper={helper} label={t("free.who")} />
      <FreeCheckFields helper={helper} />
      <details>
        <summary className={summaryClass}>
          {t("free.more")}
          <ChevronMark />
        </summary>
        <RollParticipants helper={helper} />
        <DicePlanControls helper={helper} />
      </details>
      <RollPreviewLine helper={helper} />
      <div className="flex flex-wrap gap-2">
        <button type="button" className={primaryButtonClass} disabled={isDisabled} onClick={() => send(false)}>
          {t("request")}
        </button>
        <button type="button" className={buttonClass} disabled={isDisabled} onClick={() => send(true)}>
          {t("rollForPlayer")}
        </button>
      </div>
      <p className="text-sm text-muted">{t("free.after")}</p>
      <RollResults />
    </div>
  );
}
