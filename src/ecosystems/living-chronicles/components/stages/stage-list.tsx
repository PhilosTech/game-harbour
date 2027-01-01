"use client";

import { enabledContentAddOns } from "@/ecosystems/living-chronicles/add-ons/content";
import { REVIEW_SECTIONS, type SectionId } from "@/ecosystems/living-chronicles/game-check/sections";
import type { GameStages } from "@/ecosystems/living-chronicles/hooks/use-game-stages";
import type { GenerationFlow } from "@/ecosystems/living-chronicles/hooks/use-generation-flow";
import { useLeaveGuard } from "@/ecosystems/living-chronicles/hooks/use-leave-guard";
import { useUnsaved } from "@/ecosystems/living-chronicles/hooks/use-unsaved";
import type { EditorGame } from "@/ecosystems/living-chronicles/types/editor-game";
import { useTranslations } from "next-intl";
import { SectionLinks } from "./section-links";
import { StageBody } from "./stage-body";
import { StageRow } from "./stage-row";
import { useSectionSummary } from "./use-section-summary";

const STAGES = ["details", "heroes", "settings", "generate"] as const satisfies readonly SectionId[];

type StageListProps = { game: EditorGame; stages: GameStages; flow: GenerationFlow };

export function StageList({ game, stages, flow }: StageListProps) {
  const t = useTranslations("stages");
  const { guard, dirtyKeys } = useUnsaved();
  const summary = useSectionSummary(game);
  useLeaveGuard(dirtyKeys.length > 0, guard);

  const { states, openId, broken } = stages;
  const goTo = (id: SectionId | null) => guard(() => stages.open(id));
  const isReviewLocked = REVIEW_SECTIONS.every((id) => states[id] === "locked");
  const hasAddOnTexts = game.scenes.length > 0 && enabledContentAddOns(game.addOns.addOns).length > 0;

  const row = (id: SectionId, number?: number) => (
    <StageRow
      key={id}
      id={id}
      number={number}
      title={t(`titles.${id}`)}
      summary={summary(id)}
      status={states[id]}
      isOpen={openId === id}
      isDirty={dirtyKeys.some((key) => key.split(":")[0] === id)}
      onToggle={() => goTo(openId === id ? null : id)}
    >
      <div className="space-y-4">
        <StageBody id={id} game={game} stages={stages} flow={flow} onOpen={goTo} />
        <SectionLinks text={t("broken")} sections={broken} onOpen={goTo} />
      </div>
    </StageRow>
  );

  return (
    <ol className="space-y-3">
      {STAGES.map((id, index) => row(id, index + 1))}
      <li className={`space-y-3 rounded-2xl border border-border p-3 ${isReviewLocked ? "opacity-60" : ""}`}>
        <div className="flex min-h-8 items-center gap-3 px-2">
          <span className="font-display text-xl text-accent">5</span>
          <h2 className="min-w-0 flex-1 font-semibold">{t("titles.review")}</h2>
          {isReviewLocked ? <span className="text-xs text-muted">{t("status.locked")}</span> : null}
        </div>
        {isReviewLocked ? null : (
          <ul className="space-y-3">{REVIEW_SECTIONS.filter((id) => id !== "addOns" || hasAddOnTexts).map((id) => row(id))}</ul>
        )}
      </li>
    </ol>
  );
}
