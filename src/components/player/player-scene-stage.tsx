"use client";

import { PlayerStageHeader } from "@/components/player/player-stage-header";
import { SceneMainContent } from "@/components/player/scene-main-content";
import type { OfferHelp } from "@/components/player/help-offer";
import type { ChooseWay } from "@/components/player/task-options";
import { SceneTaskSheet } from "@/components/player/scene-task-sheet";
import type { MainTextItem } from "@/ecosystems/living-chronicles/components/player/main-text-slot";
import type { ActiveSceneState } from "@/types/scene-play-state";
import type { ReactNode } from "react";

type PlayerSceneStageProps = {
  displayName: string;
  heroLabel?: string;
  heroSlotId?: string;
  gameTitle?: string;
  isConnected: boolean;
  activeScene: ActiveSceneState | null;
  claimedHeroSlotIds?: string[];
  onChooseWay?: ChooseWay;
  /** Another hero is rolling, so a choice cannot be confirmed yet. */
  isWaitingForRoll?: boolean;
  playerId?: string;
  /** Group tasks are put to the vote on the phones. */
  canVote?: boolean;
  onOfferHelp?: OfferHelp;
  /** Heroes this one is in conflict with. */
  helplessHeroSlotIds?: string[];
  mainText: MainTextItem | null;
  /** Visible game variables, right under the header. */
  stateStrip?: ReactNode;
  /** Roll request card, above the task sheet. */
  checkCard?: ReactNode;
  onOpenCharacter?: () => void;
  canOpenCharacter?: boolean;
  characterButtonLabel?: string;
  characterButtonShortLabel?: string;
};

// Layers bottom to top: background, header + state strip + scene column, check card, task sheet, bottom bar.
// Overlays (character modal, dice) are rendered by the caller above this stage.
export function PlayerSceneStage({
  displayName,
  heroLabel,
  heroSlotId,
  gameTitle,
  isConnected,
  activeScene,
  claimedHeroSlotIds,
  onChooseWay,
  isWaitingForRoll,
  playerId,
  canVote,
  onOfferHelp,
  helplessHeroSlotIds,
  mainText,
  stateStrip,
  checkCard,
  onOpenCharacter,
  canOpenCharacter,
  characterButtonLabel,
  characterButtonShortLabel,
}: PlayerSceneStageProps) {
  const hasBackground = Boolean(activeScene?.imageUrl);
  const visibleTasks = activeScene?.visibleTasks ?? [];
  const hasCharacterButton = Boolean(
    canOpenCharacter && onOpenCharacter && characterButtonLabel,
  );
  const hasBottomBar = hasCharacterButton;

  return (
    <div className="fixed inset-0 z-40 flex flex-col overflow-hidden">
      {hasBackground ? (
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url(${activeScene?.imageUrl})` }}
          aria-hidden
        />
      ) : null}
      <div
        className={`absolute inset-0 ${
          hasBackground
            ? "bg-gradient-to-t from-black/85 via-black/35 to-black/50"
            : "bg-background"
        }`}
        aria-hidden
      />

      <PlayerStageHeader
        displayName={displayName}
        heroLabel={heroLabel}
        gameTitle={gameTitle}
        isConnected={isConnected}
        isOnImage={hasBackground}
      />

      {stateStrip}

      <div className="relative flex min-h-0 flex-1 flex-col">
        <SceneMainContent
          activeScene={activeScene}
          mainText={mainText}
          isOnImage={hasBackground}
        />

        {checkCard}

        {visibleTasks.length > 0 ? (
          <SceneTaskSheet
            tasks={visibleTasks}
            ownHeroSlotId={heroSlotId}
            claimedHeroSlotIds={claimedHeroSlotIds}
            onChooseWay={onChooseWay}
            isWaitingForRoll={isWaitingForRoll}
            playerId={playerId}
            canVote={canVote}
            onOfferHelp={onOfferHelp}
            helplessHeroSlotIds={helplessHeroSlotIds}
          />
        ) : null}
      </div>

      {hasBottomBar ? (
        <div className="relative z-20 flex shrink-0 items-end gap-2 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {hasCharacterButton ? (
            <button
              type="button"
              onClick={onOpenCharacter}
              className={`min-h-11 flex-1 rounded-xl px-3 text-xs font-medium sm:text-sm ${
                hasBackground
                  ? "border border-white/30 bg-black/40 text-white backdrop-blur-sm hover:bg-black/55 active:bg-black/60"
                  : "border border-border bg-white/6 hover:border-accent active:border-accent active:bg-white/12"
              }`}
            >
              {characterButtonShortLabel ?? characterButtonLabel}
            </button>
          ) : null}
        </div>
      ) : (
        <div className="shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]" />
      )}
    </div>
  );
}
