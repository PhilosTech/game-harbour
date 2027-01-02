"use client";

import { BusyDots } from "@/components/shared/busy-dots";
import { usePendingRouter } from "@/hooks/use-pending-router";

type GameSortSelectProps = {
  label: string;
  value: string;
  options: { value: string; label: string; href: string }[];
};

export function GameSortSelect({ label, value, options }: GameSortSelectProps) {
  const router = usePendingRouter();

  const onChange = (next: string) => {
    const option = options.find((item) => item.value === next);
    if (option) router.push(option.href, { scroll: false });
  };

  return (
    <label className="flex items-center gap-2 text-sm text-muted">
      {router.isPending ? <BusyDots className="text-accent" /> : null}
      {label}
      <select
        aria-busy={router.isPending}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 rounded-xl border border-border bg-card px-3 text-sm text-foreground hover:border-accent"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
