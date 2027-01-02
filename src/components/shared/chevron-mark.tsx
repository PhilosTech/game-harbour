/** Points down when closed and up when open; follows the parent `<summary>` or `aria-expanded` button by itself. */
export function ChevronMark() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 shrink-0 transition-transform in-aria-expanded:rotate-180 in-[details[open]>summary]:rotate-180"
    >
      <path d="m5 7.5 5 5 5-5" />
    </svg>
  );
}
