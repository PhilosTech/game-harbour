"use client";

import { ADD_ONS, type AddOn } from "@/ecosystems/living-chronicles/add-ons/types";
import { sendEditorRequest } from "@/ecosystems/living-chronicles/hooks/editor-request";
import { useTranslations } from "next-intl";
import { usePendingRouter } from "@/hooks/use-pending-router";
import { useState } from "react";

type AddOnTogglesProps = {
  gameId: string;
  saved: AddOn[];
};

/** Optional mechanics of the game; each change is saved at once. */
export function AddOnToggles({ gameId, saved }: AddOnTogglesProps) {
  const t = useTranslations("addOns");
  const router = usePendingRouter();
  const [selected, setSelected] = useState(saved);
  const [isSending, setIsSaving] = useState(false);
  const isSaving = isSending || router.isPending;
  const [hasFailed, setHasFailed] = useState(false);

  const toggle = async (addOn: AddOn) => {
    const next = ADD_ONS.filter((item) => selected.includes(item) !== (item === addOn));
    setSelected(next);
    setIsSaving(true);
    const result = await sendEditorRequest(`/api/games/${gameId}/add-ons`, "PUT", { addOns: next });
    setIsSaving(false);
    setHasFailed(!result.ok);
    if (result.ok) router.refresh();
    else setSelected(selected);
  };

  return (
    <fieldset className="grid gap-3 sm:grid-cols-2" disabled={isSaving}>
      <legend className="mb-2 text-xs text-muted">{t("title")}</legend>
      {ADD_ONS.map((addOn) => (
        <label
          key={addOn}
          className={`flex min-h-11 cursor-pointer gap-3 rounded-xl border p-3 ${
            selected.includes(addOn) ? "border-accent" : "border-border hover:border-accent/60"
          }`}
        >
          <input type="checkbox" checked={selected.includes(addOn)} onChange={() => void toggle(addOn)} />
          <span className="space-y-1">
            <span className="block text-sm font-medium">{t(`names.${addOn}`)}</span>
            <span className="block text-xs text-muted">{t(`hints.${addOn}`)}</span>
          </span>
        </label>
      ))}
      {hasFailed ? (
        <p role="alert" className="text-sm text-red-400 sm:col-span-2">
          {t("saveFailed")}
        </p>
      ) : null}
    </fieldset>
  );
}
