import { useTranslations } from "next-intl";

type AdminSearchProps = {
  label: string;
  query: string;
};

/** Plain GET form: the query lives in the address, no client code needed. */
export function AdminSearch({ label, query }: AdminSearchProps) {
  const t = useTranslations("admin");

  return (
    <form role="search" className="flex gap-2">
      <input
        type="search"
        name="q"
        defaultValue={query}
        placeholder={label}
        aria-label={label}
        className="min-h-11 w-full min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-accent"
      />
      <button
        type="submit"
        className="min-h-11 rounded-xl border border-border bg-card px-4 text-sm hover:border-accent"
      >
        {t("search")}
      </button>
    </form>
  );
}
