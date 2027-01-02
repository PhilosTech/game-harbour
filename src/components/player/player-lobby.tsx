"use client";

import { BusyLabel } from "@/components/shared/busy-label";
import { BusyDots } from "@/components/shared/busy-dots";
import { CharacterCard } from "@/components/player/character-card";
import { HintButton } from "@/components/shared/hint-button";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { NO_REPLY, type ActionAck } from "@/lib/realtime-client";
import type { RoomState } from "@/session-engine/room-events";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

const PRIMARY_BUTTON_CLASS =
  "min-h-12 w-full rounded-xl bg-accent px-4 text-base font-bold text-background shadow-sm disabled:cursor-not-allowed disabled:opacity-50";

type PlayerLobbyProps = {
  roomState: RoomState;
  playerId: string;
  submitLobbyAction: (
    action: "claim_slot" | "reroll_traits" | "mark_ready",
    heroSlotId?: string,
  ) => Promise<ActionAck>;
};

export function PlayerLobby({
  roomState,
  playerId,
  submitLobbyAction,
}: PlayerLobbyProps) {
  const t = useTranslations("play");
  const locale = useLocale();
  const [actionError, setActionError] = useState<string | null>(null);
  /** Slot id or action that waits for the server. */
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const isBusy = busyKey !== null;

  const self = roomState.players.find((player) => player.id === playerId);
  const character = self?.character;
  const lobby = roomState.lobby;
  const hasHeroSlots = lobby.heroSlots.length > 0;

  const runAction = async (
    action: "claim_slot" | "reroll_traits" | "mark_ready",
    heroSlotId?: string,
  ) => {
    setActionError(null);
    setBusyKey(heroSlotId ?? action);
    try {
      const result = await submitLobbyAction(action, heroSlotId);
      if (!result.ok) {
        setActionError(mapLobbyError(result.error, t));
      }
    } catch {
      setActionError(t("lobbyErrors.UNKNOWN"));
    } finally {
      setBusyKey(null);
    }
  };

  if (!hasHeroSlots) {
    return (
      <p className="rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted">
        {t("noHeroSlotsConfigured")}
      </p>
    );
  }

  if (!character?.heroSlotId) {
    return (
      <section className="space-y-3 rounded-2xl border border-border bg-card p-5">
        <div className="space-y-1">
          <h2 className="font-semibold">{t("pickHero")}</h2>
          <p className="text-sm text-muted">{t("pickHeroHint")}</p>
        </div>
        {actionError ? (
          <p className="text-sm text-red-400" role="alert">
            {actionError}
          </p>
        ) : null}
        <ul className="space-y-2">
          {lobby.heroSlots.map((slot) => {
            const isTaken =
              slot.claimedByPlayerId !== null &&
              slot.claimedByPlayerId !== playerId;
            const label = pickLocalizedGameText(
              locale,
              slot.labelRu,
              slot.labelEn,
            );
            const strength = pickLocalizedGameText(
              locale,
              slot.strengthTraitRu,
              slot.strengthTraitEn,
            );
            const weakness = pickLocalizedGameText(
              locale,
              slot.weaknessTraitRu,
              slot.weaknessTraitEn,
            );

            return (
              <li key={slot.id}>
                <button
                  type="button"
                  disabled={isBusy || isTaken}
                  onClick={() => runAction("claim_slot", slot.id)}
                  className="w-full rounded-xl border border-border bg-white/6 px-4 py-3 text-left hover:border-accent active:border-accent active:bg-white/12 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <p className="flex items-center justify-between gap-3 font-medium">
                    {label}
                    {busyKey === slot.id ? <BusyDots className="text-accent" /> : null}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {t("heroStrength")}: {strength} ({slot.strengthValue}) ·{" "}
                    {t("heroWeakness")}: {weakness} ({slot.weaknessValue})
                  </p>
                  {isTaken ? (
                    <p className="mt-1 text-xs text-red-300">
                      {t("slotTaken")}
                    </p>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    );
  }

  if (!character.isReady) {
    const hasRolled =
      character.rolledTraits !== null && character.rolledTraits.length > 0;

    return (
      <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
        <div className="space-y-1">
          <h2 className="font-semibold">{t("characterCard")}</h2>
          <p className="text-sm text-muted">{t("characterCardHeroHint")}</p>
        </div>
        <CharacterCard character={character} heroOnly sheet={roomState.heroSheet} heroSlots={lobby.heroSlots} />

        <div className="space-y-3 border-t border-border pt-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold">{t("sharedTraits")}</h3>
            <p className="text-xs text-muted">
              {hasRolled
                ? t("sharedTraitsRerollHint")
                : t("sharedTraitsGenerateHint")}
            </p>
          </div>

          {hasRolled && character.rolledTraits ? (
            <ul className="space-y-1">
              {character.rolledTraits.map((trait) => (
                <li
                  key={trait.traitId}
                  className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2 text-sm"
                >
                  <span>
                    {pickLocalizedGameText(
                      locale,
                      trait.labelRu,
                      trait.labelEn,
                    )}
                  </span>
                  <span className="font-mono font-semibold text-accent">
                    {trait.value}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}

          <button
            type="button"
            disabled={isBusy}
            onClick={() => runAction("reroll_traits")}
            className={
              hasRolled
                ? "min-h-11 w-full rounded-xl border border-border bg-white/8 px-4 text-sm font-medium text-foreground hover:border-accent active:border-accent active:bg-white/15 disabled:opacity-50 sm:w-auto"
                : PRIMARY_BUTTON_CLASS
            }
          >
            <BusyLabel isBusy={busyKey === "reroll_traits"}>
              {hasRolled ? t("rerollTraits") : t("generateTraits")}
            </BusyLabel>
          </button>
        </div>

        {actionError ? (
          <p className="text-sm text-red-400" role="alert">
            {actionError}
          </p>
        ) : null}

        <HintButton
          onClick={() => void runAction("mark_ready")}
          isBusy={isBusy}
          blockedHint={hasRolled ? null : t("generateTraitsFirst")}
          className={
            hasRolled
              ? PRIMARY_BUTTON_CLASS
              : "min-h-12 w-full rounded-xl border border-border px-4 text-base font-medium"
          }
        >
          <BusyLabel isBusy={busyKey === "mark_ready"}>{t("markReady")}</BusyLabel>
        </HintButton>
      </section>
    );
  }

  return (
    <section className="space-y-3 rounded-2xl border border-emerald-500/30 bg-card p-5">
      <p className="text-sm text-emerald-300">{t("readyWaiting")}</p>
      <CharacterCard character={character} compact sheet={roomState.heroSheet} heroSlots={lobby.heroSlots} />
    </section>
  );
}

function mapLobbyError(
  error: string | undefined,
  t: (key: string) => string,
): string {
  if (!error) {
    return t("lobbyErrors.UNKNOWN");
  }
  if (error === NO_REPLY) {
    return t("lobbyErrors.NO_REPLY");
  }
  if (error.includes("already taken")) {
    return t("lobbyErrors.SLOT_TAKEN");
  }
  if (error.includes("Pick a hero")) {
    return t("lobbyErrors.NO_HERO");
  }
  if (error.includes("Generate traits")) {
    return t("lobbyErrors.NO_TRAITS");
  }
  if (error.includes("already locked")) {
    return t("lobbyErrors.ALREADY_READY");
  }
  if (error.includes("before the game starts")) {
    return t("lobbyErrors.NOT_LOBBY");
  }
  return error;
}
