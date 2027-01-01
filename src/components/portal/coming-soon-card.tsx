import { getTranslations } from "next-intl/server";
import Image from "next/image";

export async function ComingSoonCard() {
  const t = await getTranslations("portal");

  return (
    <article className="flex w-full flex-col overflow-hidden rounded-2xl border border-dashed border-muted/40 bg-card/50">
      <div className="relative h-44 overflow-hidden md:h-52 lg:h-60">
        <Image
          src="/images/portal/harbour.webp"
          alt=""
          fill
          sizes="(min-width: 768px) 60rem, 250vw"
          className="origin-[22%_62%] scale-[2.2] object-cover brightness-90 saturate-50"
        />
      </div>
      <div className="relative flex-1 space-y-2 bg-card p-5">
        <h3 className="font-display text-xl leading-tight">{t("moreTitle")}</h3>
        <p className="text-sm leading-relaxed text-muted">{t("moreText")}</p>
      </div>
    </article>
  );
}
