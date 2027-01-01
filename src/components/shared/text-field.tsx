import type { InputHTMLAttributes, ReactNode } from "react";

type TextFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "className" | "children"
> & {
  label: string;
  hint?: ReactNode;
};

export function TextField({ label, hint, ...input }: TextFieldProps) {
  return (
    <label className="block space-y-2">
      <span className="text-sm text-muted">{label}</span>
      <input
        {...input}
        className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-accent"
      />
      {hint ? <span className="block text-xs text-muted">{hint}</span> : null}
    </label>
  );
}
