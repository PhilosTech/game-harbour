"use client";

import { BusyLabel } from "@/components/shared/busy-label";
import { useTranslations } from "next-intl";
import { type FormEvent, useId } from "react";
import { FieldStatus } from "@/components/shared/field-status";
import { useJoinRoom } from "@/hooks/use-join-room";
import type { JoinErrorCode } from "@/lib/session-errors";

const CODE_ERRORS: JoinErrorCode[] = ["SESSION_NOT_FOUND", "SESSION_ENDED"];
const NAME_ERRORS: JoinErrorCode[] = ["NAME_TAKEN", "NAME_NOT_IN_SESSION"];

const INPUT_CLASS =
  "min-h-12 w-full rounded-xl border border-border bg-background px-3 outline-none focus:border-accent aria-invalid:border-red-400";

export function PlayJoinForm() {
  const t = useTranslations("play");
  const errorId = useId();
  const hintId = useId();
  const { errorCode, isJoining, joinRoom, clearError } = useJoinRoom();

  const isCodeError = errorCode !== null && CODE_ERRORS.includes(errorCode);
  const isNameError = errorCode !== null && NAME_ERRORS.includes(errorCode);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    void joinRoom(
      String(formData.get("code") ?? "").trim(),
      String(formData.get("name") ?? "").trim(),
    );
  };

  const error = errorCode ? (
    <div id={errorId} role="alert">
      <FieldStatus tone="error">{t(`errors.${errorCode}`)}</FieldStatus>
    </div>
  ) : null;

  return (
    <form onSubmit={onSubmit} onChange={clearError} className="space-y-4">
      <div className="space-y-2">
        <label className="block space-y-2">
          <span className="text-sm text-muted">{t("enterCode")}</span>
          <input
            name="code"
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            required
            minLength={4}
            maxLength={8}
            placeholder="ABC123"
            aria-invalid={isCodeError}
            aria-describedby={isCodeError ? errorId : undefined}
            className={`${INPUT_CLASS} text-center text-lg tracking-widest uppercase`}
          />
        </label>
        {isCodeError ? error : null}
      </div>
      <div className="space-y-2">
        <label className="block space-y-2">
          <span className="text-sm text-muted">{t("yourName")}</span>
          <input
            name="name"
            type="text"
            required
            maxLength={32}
            autoComplete="nickname"
            aria-invalid={isNameError}
            aria-describedby={isNameError ? errorId : hintId}
            className={INPUT_CLASS}
          />
        </label>
        {isNameError ? (
          error
        ) : (
          <p id={hintId} className="text-xs text-muted">
            {t("nameHint")}
          </p>
        )}
      </div>
      {!isCodeError && !isNameError ? error : null}
      <button
        type="submit"
        disabled={isJoining}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-accent font-semibold text-background hover:bg-accent-hover disabled:opacity-60"
      >
        <BusyLabel isBusy={isJoining}>{t("join")}</BusyLabel>
      </button>
    </form>
  );
}
