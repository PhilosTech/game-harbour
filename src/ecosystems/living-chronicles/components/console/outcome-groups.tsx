"use client";

import { useTranslations } from "next-intl";
import { useHostConsole } from "./console-context";
import { ConsolePanel } from "./console-panel";
import { OutcomeGroupBlock } from "./outcome-group-block";

export function OutcomeGroups() {
  const t = useTranslations("hostConsole.outcomes");
  const { scene } = useHostConsole();
  const groups = scene?.outcomeGroups ?? [];

  return (
    <ConsolePanel id="console-outcomes" title={t("title")}>
      {groups.length === 0 ? (
        <p className="text-sm text-muted">{t("noOutcomes")}</p>
      ) : (
        groups.map((group) => <OutcomeGroupBlock key={group.group} group={group} />)
      )}
    </ConsolePanel>
  );
}
