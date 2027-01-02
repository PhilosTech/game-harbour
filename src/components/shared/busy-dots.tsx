const DELAYS = ["0ms", "140ms", "280ms"];

/** Jumping dots in the colour and size of the text around them. */
export function BusyDots({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`inline-flex items-center gap-[0.3em] ${className}`}>
      {DELAYS.map((animationDelay) => (
        <span key={animationDelay} className="busy-dot h-[0.4em] w-[0.4em] rounded-full bg-current" style={{ animationDelay }} />
      ))}
    </span>
  );
}
