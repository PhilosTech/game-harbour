"use client";

import { useTranslations } from "next-intl";
import { heroSlotLabel } from "@/ecosystems/living-chronicles/lib/console/console-labels";
import { claimedHeroSlotIds } from "@/session-engine/room-checks";
import { useHostConsole } from "./console-context";

/** Before the first scene: the roles nobody took and one line that explains them for the whole game. */
export function AbsentHeroesNote() {
  const t = useTranslations("hostConsole.now");
  const { room, locale } = useHostConsole();
  const claimed = claimedHeroSlotIds(room);
  const absent = room.lobby.heroSlots.filter((slot) => !claimed.includes(slot.id));
  if (claimed.length === 0 || absent.length === 0) return null;

  const names = absent.map((slot) => heroSlotLabel(slot.id, room.lobby, locale)).join(", ");
  return (
    <div className="space-y-1 rounded-xl border border-amber-500/50 p-3 text-sm" role="note">
      <p>{t("absentHeroes", { names })}</p>
      <p className="italic">{t("absentHeroesSay")}</p>
    </div>
  );
}
