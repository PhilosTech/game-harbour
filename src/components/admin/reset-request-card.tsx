import { getFormatter, getTranslations } from "next-intl/server";
import { ResetCandidateCard } from "@/components/admin/reset-candidate-card";
import { ResetDecisionButton } from "@/components/admin/reset-decision-button";
import type { AdminResetRequest } from "@/server/admin/reset-requests";

export async function ResetRequestCard({ request }: { request: AdminResetRequest }) {
  const t = await getTranslations("admin.requests");
  const format = await getFormatter();

  return (
    <li className="space-y-4 rounded-2xl border border-border bg-card p-5">
      <p className="text-sm text-muted">
        {t("received", {
          date: format.dateTime(request.createdAt, {
            dateStyle: "medium",
            timeStyle: "short",
          }),
        })}
      </p>
      {request.note ? (
        <p className="text-sm break-words">
          <span className="text-muted">{t("note")}: </span>
          {request.note}
        </p>
      ) : null}
      {request.candidates.length > 0 ? (
        request.candidates.map((candidate) => (
          <ResetCandidateCard
            key={candidate.id}
            requestId={request.id}
            hints={request.hints}
            candidate={candidate}
          />
        ))
      ) : (
        <div className="space-y-2 text-sm">
          {(["username", "recoveryWord", "game"] as const).map((field) => (
            <p key={field} className="break-words">
              <span className="text-muted">{t(field)}: </span>
              {request.hints[field] || t("notGiven")}
            </p>
          ))}
          <p className="text-muted">{t("noCandidates")}</p>
        </div>
      )}
      <ResetDecisionButton
        requestId={request.id}
        label={t("reject")}
        confirmText={t("rejectConfirm")}
      />
    </li>
  );
}
