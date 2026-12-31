"use client";

import { useTranslations } from "next-intl";

type HeroNameFieldsProps = {
  labelRu: string;
  labelEn: string;
  onChange: (patch: { labelRu?: string; labelEn?: string }) => void;
};

const inputClass =
  "min-h-11 flex-1 rounded-lg border border-border bg-background px-3 text-xs outline-none focus:border-accent";

export function HeroNameFields({ labelRu, labelEn, onChange }: HeroNameFieldsProps) {
  const t = useTranslations("bridge");
  return (
    <div className="flex flex-wrap gap-2">
      <input
        value={labelRu}
        onChange={(event) => onChange({ labelRu: event.target.value })}
        aria-label={t("heroNameRu")}
        placeholder={t("heroNameRu")}
        maxLength={80}
        className={inputClass}
      />
      <input
        value={labelEn}
        onChange={(event) => onChange({ labelEn: event.target.value })}
        aria-label={t("heroNameEn")}
        placeholder={t("heroNameEn")}
        maxLength={80}
        className={inputClass}
      />
    </div>
  );
}
