import { getTranslations } from "next-intl/server";

const STEPS = ["room", "join", "play"] as const;

export async function HowItWorks() {
  const t = await getTranslations("chronicles.how");

  return (
    <section className="space-y-4">
      <h2 className="font-display text-2xl leading-tight">{t("title")}</h2>
      <ol className="grid gap-4 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <li key={step} className="flex gap-3 rounded-2xl border border-border bg-card/60 p-4">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-accent/50 font-display text-accent"
            >
              {index + 1}
            </span>
            <p className="text-sm leading-relaxed text-muted">{t(step)}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
