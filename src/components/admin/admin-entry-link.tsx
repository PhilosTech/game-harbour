import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { routes } from "@/lib/routes";

export async function AdminEntryLink({ locale }: { locale: string }) {
  const t = await getTranslations("admin");

  return (
    <Link
      href={routes.admin.overview(locale)}
      prefetch={false}
      aria-label={t("signIn")}
      title={t("signIn")}
      className="inline-flex h-[2.875rem] w-[2.875rem] shrink-0 items-center justify-center rounded-xl border border-border bg-card/95 text-accent shadow-sm backdrop-blur-sm hover:border-accent"
    >
      {/* "crown" from Lucide (ISC licence). */}
      <svg
        viewBox="0 0 24 24"
        width={24}
        height={24}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="shrink-0"
      >
        <path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z" />
        <path d="M5 21h14" />
      </svg>
    </Link>
  );
}
