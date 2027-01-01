import { getTranslations } from "next-intl/server";
import { ResetDecisionButton } from "@/components/admin/reset-decision-button";
import { FieldStatus } from "@/components/shared/field-status";
import type { MatchLevel, RecoveryHints } from "@/lib/recovery-match";
import type { ResetCandidate } from "@/server/admin/reset-requests";

const LEVEL_CLASS: Record<MatchLevel, string> = {
  match: "bg-emerald-950 text-emerald-200",
  close: "bg-amber-950 text-amber-100",
  differs: "bg-red-950 text-red-200",
  empty: "bg-white/8 text-muted",
};

type ResetCandidateCardProps = {
  requestId: string;
  hints: RecoveryHints;
  candidate: ResetCandidate;
};

export async function ResetCandidateCard({
  requestId,
  hints,
  candidate,
}: ResetCandidateCardProps) {
  const t = await getTranslations("admin.requests");
  const { match, username, displayName } = candidate;
  const facts = {
    username,
    recoveryWord: candidate.recoveryWord ?? t("notSet"),
    game: candidate.gameTitles.join(" / ") || t("notSet"),
  };

  return (
    <div className="space-y-3 rounded-xl border border-border bg-background/60 p-4">
      <h2 className="font-medium break-words">
        {displayName && displayName !== username
          ? `${displayName} (${username})`
          : username}
      </h2>
      <dl className="space-y-3 text-sm">
        {(["username", "recoveryWord", "game"] as const).map((field) => (
          <div key={field} className="space-y-1">
            <dt className="flex flex-wrap items-center gap-2 text-muted">
              {t(field)}
              <span className={`rounded-lg px-2 py-0.5 text-xs ${LEVEL_CLASS[match[field]]}`}>
                {t(`levels.${match[field]}`)}
              </span>
            </dt>
            <dd className="grid gap-x-4 break-words sm:grid-cols-2">
              <span>
                <span className="text-muted">{t("answer")}: </span>
                {hints[field] || t("notGiven")}
              </span>
              <span>
                <span className="text-muted">{t("fact")}: </span>
                {facts[field]}
              </span>
            </dd>
          </div>
        ))}
      </dl>
      {match.recoveryWord === "match" ? null : (
        <FieldStatus tone="warning">{t("wordWarning")}</FieldStatus>
      )}
      <ResetDecisionButton
        requestId={requestId}
        hostId={candidate.id}
        label={t("approve", { name: username })}
        confirmText={t("approveConfirm", { name: username })}
      />
    </div>
  );
}
