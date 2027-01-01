import { getLocale, getTranslations } from "next-intl/server";
import { ReturnToSessionLink } from "@/components/bridge/return-to-session-link";
import { RoomCodeCopy } from "@/components/bridge/room-code-copy";
import { pickLocalizedGameText } from "@/lib/game-content-i18n";
import { routes } from "@/lib/routes";
import type { getHostActiveLiveSessions } from "@/server/sessions";

type ActiveSessionsProps = {
  sessions: Awaited<ReturnType<typeof getHostActiveLiveSessions>>;
};

export async function ActiveSessions({ sessions }: ActiveSessionsProps) {
  const t = await getTranslations("bridge");
  const locale = await getLocale();
  if (sessions.length === 0) return null;

  return (
    <section className="space-y-4 rounded-2xl border border-accent/50 bg-card p-5">
      <div className="space-y-1">
        <h2 className="font-display text-2xl leading-tight">
          {t("activeSessions")}
        </h2>
        <p className="text-sm text-muted">{t("activeSessionsHint")}</p>
      </div>
      <ul className="space-y-3">
        {sessions.map((session) => (
          <li
            key={session.id}
            className="flex flex-col gap-3 rounded-xl border border-border bg-background/60 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="space-y-2">
              <p className="font-medium">
                {pickLocalizedGameText(
                  locale,
                  session.game.titleRu,
                  session.game.titleEn,
                )}
              </p>
              <RoomCodeCopy
                roomCode={session.roomCode}
                label={t("roomCodeLabel")}
              />
              <p className="text-sm text-muted">
                {session.phase === "ACTIVE"
                  ? t("sessionPhaseActive")
                  : t("sessionPhaseLobby")}
                {" · "}
                {t("sessionPlayerCount", { count: session._count.players })}
              </p>
            </div>
            <ReturnToSessionLink
              href={routes.chronicles.session(locale, session.id)}
              label={t("returnToSession")}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
