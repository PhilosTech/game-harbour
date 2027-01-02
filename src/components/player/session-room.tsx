"use client";

import { BusyScreen } from "@/components/shared/busy-screen";
import { MyCharacterModal } from "@/components/player/my-character-modal";
import { PlayerLobby } from "@/components/player/player-lobby";
import { PlayerSceneStage } from "@/components/player/player-scene-stage";
import { CheckPromptCard } from "@/ecosystems/living-chronicles/components/player/check-prompt-card";
import { CheckVerdictLayer } from "@/ecosystems/living-chronicles/components/player/check-verdict-layer";
import { PlayerItems } from "@/ecosystems/living-chronicles/components/player/player-items";
import { PlayerVariablesStrip } from "@/ecosystems/living-chronicles/components/player/player-variables-strip";
import { StoryLogModal } from "@/ecosystems/living-chronicles/components/player/story-log-modal";
import { usePlayerStageContent } from "@/ecosystems/living-chronicles/components/player/use-player-stage-content";
import { clearPlayerSession } from "@/lib/player-session-storage";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { hasAddOn } from "@/session-engine/room-add-ons";
import { claimedHeroSlotIds } from "@/session-engine/room-checks";
import { useRoomSocket } from "@/hooks/use-room-socket";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { routes } from "@/lib/routes";

type SessionRoomProps = {
  sessionId: string;
  playerId: string;
  roomCode: string;
  displayName: string;
  locale: string;
};

export function SessionRoom({
  sessionId,
  playerId,
  roomCode,
  displayName,
  locale,
}: SessionRoomProps) {
  const t = useTranslations("session");
  const tp = useTranslations("play");
  const tRoles = useTranslations("taskRoles");
  const tStage = useTranslations("playerStage");
  const router = useRouter();
  const {
    roomState,
    isConnected,
    error,
    submitCheckRoll,
    submitTaskChoice,
    submitWayChange,
    submitHelpOffer,
    submitLobbyAction,
  } = useRoomSocket({
    role: "player",
    sessionId,
    playerId,
  });
  const [isCardOpen, setIsCardOpen] = useState(false);
  const [isStoryLogOpen, setIsStoryLogOpen] = useState(false);
  const stageContent = usePlayerStageContent(roomState, playerId, locale);

  const self = roomState?.players.find((player) => player.id === playerId);
  const myCharacter = self?.character;
  const heroLabel = myCharacter?.heroSlotId
    ? pickLocalizedGameText(
        locale,
        myCharacter.heroLabelRu,
        myCharacter.heroLabelEn,
      )
    : undefined;
  const gameTitle = roomState
    ? pickLocalizedGameText(
        locale,
        roomState.gameTitleRu,
        roomState.gameTitleEn,
      )
    : null;
  const canShowCard =
    myCharacter?.heroSlotId &&
    myCharacter.rolledTraits &&
    myCharacter.rolledTraits.length > 0;
  const activeScene = roomState?.activeScene ?? null;
  const hasBackground = Boolean(activeScene?.imageUrl);
  const storyLog = roomState?.storyLog ?? [];
  const changeableTask = activeScene?.visibleTasks.find((task) => task.canChangeWay);
  const hasPhoneHelp = roomState ? hasAddOn(roomState.game, "PHONE_HELP") : false;

  useEffect(() => {
    if (roomState?.phase === "ENDED") {
      clearPlayerSession(sessionId, roomCode);
    }
  }, [roomState?.phase, sessionId, roomCode]);

  if (roomState?.phase === "ENDED") {
    return (
      <div className="flex flex-col items-center gap-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-8 text-center">
        <p className="text-lg font-semibold">{tp("sessionEndedTitle")}</p>
        <button
          type="button"
          onClick={() => router.push(routes.chronicles.landing(locale))}
          className="min-h-11 w-full max-w-xs rounded-xl bg-accent px-5 text-sm font-semibold text-background"
        >
          {tp("backToChronicles")}
        </button>
        <p className="max-w-xs text-sm text-muted">{tp("sessionEndedHint")}</p>
      </div>
    );
  }

  if (roomState?.phase === "ACTIVE") {
    return (
      <>
        <PlayerSceneStage
          displayName={displayName}
          heroLabel={heroLabel}
          gameTitle={gameTitle ?? undefined}
          isConnected={isConnected}
          activeScene={activeScene}
          taskContext={{
            ownHeroSlotId: myCharacter?.heroSlotId ?? undefined,
            claimedHeroSlotIds: claimedHeroSlotIds(roomState),
            playerId,
            canVote: hasPhoneHelp,
            onOfferHelp: hasPhoneHelp ? submitHelpOffer : undefined,
            helplessHeroSlotIds: roomState.heroSheet?.relations.flatMap((relation) =>
              relation.kind === "CONFLICT" ? [relation.heroSlotId] : [],
            ),
            onChooseWay: stageContent.ownPrompt ? undefined : submitTaskChoice,
            isWaitingForRoll: Boolean(
              hasAddOn(roomState.game, "PAIR_TASKS") ? roomState.pairedPrompt : roomState.checkPrompt,
            ),
            rollerNameOf: stageContent.rollerNameOf,
            heroNameOf: stageContent.heroNameOf,
          }}
          mainText={stageContent.mainText}
          stateStrip={
            <>
              <PlayerVariablesStrip
                definitions={stageContent.variableDefinitions}
                values={stageContent.variableValues}
                isOnImage={hasBackground}
              />
              <PlayerItems
                items={roomState.inventory ?? []}
                isOnImage={hasBackground}
              />
            </>
          }
          checkCard={
            stageContent.ownPrompt ? (
              <CheckPromptCard
                key={stageContent.ownPrompt.requestId}
                prompt={stageContent.ownPrompt}
                onRoll={submitCheckRoll}
                onChangeWay={changeableTask ? () => submitWayChange(changeableTask.id) : undefined}
              />
            ) : stageContent.rollingNames.length > 0 ? (
              <p
                role="status"
                className="relative z-20 mx-4 mb-3 shrink-0 rounded-xl border border-border bg-card/95 px-3 py-2 text-center text-sm"
              >
                {tRoles("rollingNow", { names: stageContent.rollingNames.join(", ") })}
              </p>
            ) : null
          }
          canOpenCharacter={Boolean(canShowCard)}
          characterButtonLabel={tp("myCharacterCard")}
          characterButtonShortLabel={tp("myCharacterCardShort")}
          onOpenCharacter={() => setIsCardOpen(true)}
          onOpenStoryLog={storyLog.length > 0 ? () => setIsStoryLogOpen(true) : undefined}
          storyLogButtonLabel={tStage("storyLogButton", { count: storyLog.length })}
        />

        {error ? (
          <p
            className="fixed inset-x-4 top-[max(3.5rem,env(safe-area-inset-top))] z-55 rounded-lg bg-red-950/90 px-3 py-2 text-center text-sm text-red-200"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        <CheckVerdictLayer
          verdict={stageContent.verdict}
          rollerNameOf={stageContent.rollerNameOf}
        />

        <StoryLogModal entries={storyLog} isOpen={isStoryLogOpen} onClose={() => setIsStoryLogOpen(false)} />

        {myCharacter && canShowCard ? (
          <MyCharacterModal
            character={myCharacter}
            sheet={roomState?.heroSheet}
            heroSlots={roomState?.lobby.heroSlots}
            isOpen={isCardOpen}
            onClose={() => setIsCardOpen(false)}
          />
        ) : null}
      </>
    );
  }

  return (
    <div className="space-y-6 px-4 py-8 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(2rem,env(safe-area-inset-top))]">
      <div className="flex items-center justify-between gap-2">
        <div className="rounded-xl border border-border bg-card px-3 py-1.5">
          <p className="text-sm leading-tight">
            <span className="font-bold text-accent">
              {heroLabel ?? displayName}
            </span>
            {heroLabel ? (
              <span className="ml-1.5 text-xs text-muted">· {displayName}</span>
            ) : null}
          </p>
        </div>
        <span
          className={`rounded-lg px-3 py-1 text-sm ${isConnected ? "bg-emerald-900/40 text-emerald-200" : "bg-red-900/40 text-red-200"}`}
        >
          {isConnected ? t("connected") : t("disconnected")}
        </span>
      </div>
      {gameTitle ? (
        <p className="text-center text-base font-semibold text-foreground">
          {gameTitle}
        </p>
      ) : null}

      {error ? (
        <p className="text-sm text-red-400" role="alert">
          {error}
        </p>
      ) : null}

      {!roomState && !error ? <BusyScreen>{t("connecting")}</BusyScreen> : null}

      {roomState?.phase === "LOBBY" && roomState ? (
        <PlayerLobby
          roomState={roomState}
          playerId={playerId}
          submitLobbyAction={submitLobbyAction}
        />
      ) : null}

      {myCharacter && canShowCard ? (
        <MyCharacterModal
          character={myCharacter}
            sheet={roomState?.heroSheet}
            heroSlots={roomState?.lobby.heroSlots}
          isOpen={isCardOpen}
          onClose={() => setIsCardOpen(false)}
        />
      ) : null}
    </div>
  );
}
