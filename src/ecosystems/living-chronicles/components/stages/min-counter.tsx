type MinCounterProps = { text: string; isEnough: boolean };

/** Live count against the minimum, so a removal shows its effect before saving. */
export function MinCounter({ text, isEnough }: MinCounterProps) {
  return (
    <p role="status" className={`text-sm font-medium ${isEnough ? "text-emerald-300" : "text-red-300"}`}>
      {text} {isEnough ? "✓" : ""}
    </p>
  );
}
