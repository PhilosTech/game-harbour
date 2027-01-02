"use client";

import { BusyScreen } from "@/components/shared/busy-screen";
import { getStoredPlayerSession } from "@/lib/player-session-storage";
import { PlayJoinForm } from "@/components/player/play-join-form";
import { SessionRoom } from "@/components/player/session-room";
import { EntryShell } from "@/components/shared/entry-shell";
import { useTranslations } from "next-intl";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { StoredPlayerSession } from "@/lib/player-session-storage";
import { routes } from "@/lib/routes";

export default function PlayRoomPage() {
  const params = useParams<{ locale: string; sessionId: string }>();
  const router = useRouter();
  const t = useTranslations("play");
  const tSession = useTranslations("session");
  const [stored, setStored] = useState<StoredPlayerSession | null | undefined>(
    undefined,
  );

  useEffect(() => {
    setStored(getStoredPlayerSession(params.sessionId));
  }, [params.sessionId]);

  if (stored === undefined) {
    return (
      <main className="mx-auto flex min-h-page max-w-md items-center justify-center px-4">
        <BusyScreen>{tSession("connecting")}</BusyScreen>
      </main>
    );
  }

  if (!stored || stored.sessionId !== params.sessionId) {
    return (
      <EntryShell title={t("title")} subtitle={t("rejoinPrompt")}>
        <section className="rounded-2xl border border-border bg-card p-5">
          <PlayJoinForm />
        </section>
        <button
          type="button"
          onClick={() => router.push(routes.chronicles.landing(params.locale))}
          className="text-sm text-muted underline"
        >
          {t("backToChronicles")}
        </button>
      </EntryShell>
    );
  }

  return (
    <main className="relative mx-auto min-h-page max-w-md">
      <SessionRoom
        sessionId={stored.sessionId}
        playerId={stored.playerId}
        roomCode={stored.roomCode}
        displayName={stored.displayName}
        locale={params.locale}
      />
    </main>
  );
}
