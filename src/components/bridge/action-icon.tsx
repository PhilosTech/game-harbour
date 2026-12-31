const PATHS = {
  play: ["M7 5l12 7-12 7z"],
  edit: ["M4 20h4L19 9l-4-4L4 16z", "M13 7l4 4"],
  copy: ["M9 9h11v11H9z", "M5 15H4V4h11v1"],
  publish: ["M12 15V4", "M8 8l4-4 4 4", "M4 15v5h16v-5"],
  archive: ["M3 5h18v4H3z", "M5 9v11h14V9", "M10 13h4"],
  restore: ["M4 9h10a6 6 0 010 12H8", "M8 5L4 9l4 4"],
  delete: ["M4 7h16", "M9 7V4h6v3", "M6 7l1 13h10l1-13"],
} as const;

export type ActionIconName = keyof typeof PATHS;

export function ActionIcon({ name }: { name: ActionIconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={18}
      height={18}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      {PATHS[name].map((path) => (
        <path key={path} d={path} />
      ))}
    </svg>
  );
}
