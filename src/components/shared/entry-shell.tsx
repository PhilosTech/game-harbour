import type { ReactNode } from "react";
import { PageBackdrop } from "@/components/shared/page-backdrop";

type EntryShellProps = {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  children: ReactNode;
};

/** One centred form over the harbour picture: sign in, register, join. */
export function EntryShell({
  title,
  eyebrow,
  subtitle,
  children,
}: EntryShellProps) {
  return (
    <main className="mx-auto flex min-h-page max-w-md flex-col gap-6 px-4 pt-[11rem] pb-[calc(env(safe-area-inset-bottom)+2rem)] md:justify-center md:pt-4">
      <PageBackdrop
        src="/images/portal/harbour.webp"
        heightClassName="h-[16rem] md:h-[38rem] lg:h-[31rem]"
      />
      <header className="space-y-2 text-center">
        {eyebrow ? (
          <p className="text-sm font-medium text-accent">{eyebrow}</p>
        ) : null}
        <h1 className="font-display text-3xl leading-tight text-balance">
          {title}
        </h1>
        {subtitle ? (
          <p className="text-sm text-foreground/85">{subtitle}</p>
        ) : null}
      </header>
      {children}
    </main>
  );
}
