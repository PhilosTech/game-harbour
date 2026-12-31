"use client";

import { useTranslations } from "next-intl";
import { useRollHelper } from "@/ecosystems/living-chronicles/hooks/use-roll-helper";
import { playerLabel, traitLabelFor } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import type { ConsoleScene } from "@/ecosystems/living-chronicles/lib/console/console-scene";
import { useHostConsole } from "./console-context";
import { ConsolePanel } from "./console-panel";
import { buttonClass, primaryButtonClass } from "./console-styles";
import { DicePlanControls } from "./dice-plan-controls";
import { RollCheckPicker } from "./roll-check-picker";
import { RollParticipants } from "./roll-participants";
import { RollPreviewLine } from "./roll-preview-line";
import { RollResults } from "./roll-result";
import { RollRoleNotice } from "./roll-role-notice";

export function RollHelper() {
  const t = useTranslations("hostConsole.roll");
  const { scene } = useHostConsole();
  return (
    <ConsolePanel id="console-roll" title={t("title")}>
      {scene ? <RollHelperForm key={scene.scene.sceneKey} scene={scene} /> : <p className="text-sm text-muted">{t("noScene")}</p>}
    </ConsolePanel>
  );
}

function RollHelperForm({ scene }: { scene: ConsoleScene }) {
  const t = useTranslations("hostConsole.roll");
  const { room, locale, run, isBusy, skippedGroups } = useHostConsole();
  const helper = useRollHelper(room, scene.scene.sceneKey, scene.game?.checks ?? []);
  const pending = room.pendingCheck;
  const isSkipped = helper.check ? skippedGroups.has(helper.check.group) : false;

  const send = (rolledByHost: boolean) => {
    const draft = helper.buildDraft(traitLabelFor(helper.traitKey, room.game, room.lobby, locale), rolledByHost);
    if (draft) void run({ type: "check_requested", request: draft });
  };

  if (room.players.length === 0) return <p className="text-sm text-muted">{t("noPlayers")}</p>;

  return (
    <div className="space-y-3">
      {pending ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-accent/60 p-3 text-sm" role="status">
          <span className="min-w-0 flex-1">
            {t("waiting", { player: playerLabel(room.players.find((player) => player.id === pending.playerId), locale) })}
          </span>
          <button
            type="button"
            className={buttonClass}
            disabled={isBusy}
            onClick={() => void run({ type: "check_cancelled", requestId: pending.requestId })}
          >
            {t("cancel")}
          </button>
        </div>
      ) : null}

      <RollCheckPicker helper={helper} />
      <RollRoleNotice helper={helper} />
      {isSkipped ? null : (
        <>
          <RollParticipants helper={helper} />
          <DicePlanControls helper={helper} />
          <RollPreviewLine helper={helper} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primaryButtonClass} disabled={isBusy || !helper.playerId} onClick={() => send(false)}>
              {t("request")}
            </button>
            <button type="button" className={buttonClass} disabled={isBusy || !helper.playerId} onClick={() => send(true)}>
              {t("rollForPlayer")}
            </button>
          </div>
        </>
      )}
      <RollResults />
    </div>
  );
}
