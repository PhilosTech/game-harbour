import type { SVGProps } from "react";

/** Brand mark: a lighthouse inside a polyhedral die. */
export function HarbourMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M24 3 42 13.5v21L24 45 6 34.5v-21z" />
      <path d="m20.3 34 1.7-15h4l1.7 15z" fill="currentColor" />
      <path d="M21 16h6v-3l-3-2.5-3 2.5z" fill="currentColor" />
      <path d="M17.5 14.5 11 12.8M17.5 17.5 11 20M30.5 14.5 37 12.8M30.5 17.5 37 20" />
      <path d="M12 35.5c2.4-1.7 4.6-1.7 7 0s4.6 1.7 7 0 4.6-1.7 7 0c1 .7 2 1 3 1" />
    </svg>
  );
}
