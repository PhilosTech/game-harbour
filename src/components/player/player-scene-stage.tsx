"use client";

import { PlayerStageHeader } from "@/components/player/player-stage-header";
import { SceneMainContent } from "@/components/player/scene-main-content";
import type { TaskCardContext } from "@/components/player/scene-task-card";
import { SceneTaskSheet } from "@/components/player/scene-task-sheet";
import type { MainTextItem } from "@/ecosystems/living-chronicles/components/player/main-text-slot";
import type { ActiveSceneState } from "@/types/scene-play-state";
import type { ReactNode } from "react";

type PlayerSceneStageProps = {
  displayName: string;
  heroLabel?: string;
  gameTitle?: string;
  isConnected: boolean;
  activeScene: ActiveSceneState | null;
  /** What the task cards need to know about this player and the table. */
  taskContext: TaskCardContext;
  mainText: MainTextItem | null;
  /** Visible game variables, right under the header. */
  stateStrip?: ReactNode;
  /** Roll request card, above the task sheet. */
  checkCard?: ReactNode;
  onOpenCharacter?: () => void;
  canOpenCharacter?: boolean;
  characterButtonLabel?: string;
  characterButtonShortLabel?: string;
  /** Undefined until there is something to reread. */
  onOpenStoryLog?: () => void;
  storyLogButtonLabel?: string;
};

// Layers bottom to top: background, header + state strip + scene column, check card, task sheet, bottom bar.
// Overlays (character modal, dice) are rendered by the caller above this stage.
export function PlayerSceneStage({
  displayName,
  heroLabel,
  gameTitle,
  isConnected,
  activeScene,
  taskContext,
  mainText,
  stateStrip,
  checkCard,
  onOpenCharacter,
  canOpenCharacter,
  characterButtonLabel,
  characterButtonShortLabel,
  onOpenStoryLog,
  storyLogButtonLabel,
}: PlayerSceneStageProps) {
  const hasBackground = Boolean(activeScene?.imageUrl);
  // A finished task leaves the list: its result is the main text, then the story log.
  const openTasks = activeScene?.visibleTasks.filter((task) => !task.isDone) ?? [];
  const hasCharacterButton = Boolean(
    canOpenCharacter && onOpenCharacter && characterButtonLabel,
  );
  const hasBottomBar = hasCharacterButton || Boolean(onOpenStoryLog);
  const barButtonClass = `min-h-11 flex-1 rounded-xl px-3 text-xs font-medium sm:text-sm ${
    hasBackground
      ? "border border-white/30 bg-black/40 text-white backdrop-blur-sm hover:bg-black/55 active:bg-black/60"
      : "border border-border bg-white/6 hover:border-accent active:border-accent active:bg-white/12"
  }`;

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
          hasOpenTasks={openTasks.length > 0}
          isOnImage={hasBackground}
        />

        {checkCard}

        {openTasks.length > 0 ? (
          <SceneTaskSheet tasks={openTasks} context={taskContext} />
        ) : null}
      </div>

      {hasBottomBar ? (
        <div className="relative z-20 flex shrink-0 items-end gap-2 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {onOpenStoryLog ? (
            <button type="button" onClick={onOpenStoryLog} className={barButtonClass}>
              {storyLogButtonLabel}
            </button>
          ) : null}
          {hasCharacterButton ? (
            <button type="button" onClick={onOpenCharacter} className={barButtonClass}>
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
