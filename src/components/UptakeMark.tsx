import { useId } from "react";

/** Logo d'upTake (repris tel quel d'uptake.me) : carré dégradé, flèche montante, point rouge. */
export function UptakeMark({ size = 22, className = "" }: { size?: number; className?: string }) {
  const id = `ut-grad-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className={className} style={{ flex: "none" }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2457FF" />
          <stop offset="0.45" stopColor="#3B6BFF" />
          <stop offset="1" stopColor="#7B5CFF" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${id})`} />
      <g transform="translate(3.2 3.2) scale(.8)">
        <path d="M9.5 13v5.5a6.5 6.5 0 0 0 13 0V7.5" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M18.3 11.2 22.5 7l4.2 4.2" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="9.5" cy="8" r="2.6" fill="#FF5B5B" stroke="#fff" strokeWidth="1" />
      </g>
    </svg>
  );
}
