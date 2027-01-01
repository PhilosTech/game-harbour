import { BridgeBackLink } from "@/components/bridge/bridge-back-link";
import { SessionConsole } from "@/components/bridge/session-console";
import { auth } from "@/lib/auth";
import { getTranslations } from "next-intl/server";
import { notFound, redirect } from "next/navigation";
import {
  getLiveSessionForHost,
  getSessionMasterNotes,
  getSessionScenesForHost,
  SessionError,
} from "@/server/sessions";
import { routes } from "@/lib/routes";

type Props = {
  params: Promise<{ locale: string; sessionId: string }>;
};

export default async function BridgeSessionPage({ params }: Props) {
  const { locale, sessionId } = await params;
  const authSession = await auth();
  const t = await getTranslations("session");
  const tBridge = await getTranslations("bridge");

  if (!authSession?.user?.id) {
    redirect(routes.account.login(locale));
  }

  try {
    const [liveSession, scenes, masterNotes] = await Promise.all([
      getLiveSessionForHost(sessionId, authSession.user.id),
      getSessionScenesForHost(sessionId, authSession.user.id),
      getSessionMasterNotes(sessionId, authSession.user.id),
    ]);

    return (
      <main className="mx-auto flex min-h-page max-w-[1600px] flex-col gap-4 px-3 pb-[calc(2rem+env(safe-area-inset-bottom))] sm:px-4">
        <header className="space-y-3">
          <BridgeBackLink
            href={routes.chronicles.bridge(locale)}
            label={tBridge("backToDashboard")}
          />
          <div className="space-y-1">
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">
              Master Bridge
            </p>
            <h1 className="text-2xl font-bold">{t("consoleTitle")}</h1>
          </div>
        </header>
        <SessionConsole
          sessionId={liveSession.id}
          hostId={authSession.user.id}
          roomCode={liveSession.roomCode}
          scenes={scenes}
          masterNotes={masterNotes}
        />
      </main>
    );
  } catch (error) {
    if (error instanceof SessionError && error.code === "NOT_FOUND") {
      notFound();
    }
    throw error;
  }
}
