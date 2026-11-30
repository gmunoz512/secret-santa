// Brand line art: the bow above the wordmark, the gold gift box at the foot of
// the sidebar, and the hand-drawn underline in the hero.

export function Bow({ className, filled = false }: { className?: string; filled?: boolean }) {
  return (
    <svg className={className} viewBox="0 0 48 30" aria-hidden="true" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={filled ? 0 : 1.5} strokeLinecap="round" strokeLinejoin="round">
      {filled ? (
        <>
          <path d="M24 13C19 4 7 1 5 7c-2 5 6 9 19 6Z" />
          <path d="M24 13c5-9 17-12 19-6 2 5-6 9-19 6Z" />
          <path d="M22.5 14 15 28l4.5-1.5 2.5 3 2-15.5ZM25.5 14 33 28l-4.5-1.5-2.5 3-2-15.5Z" opacity=".85" />
          <ellipse cx="24" cy="13" rx="3.4" ry="3" />
        </>
      ) : (
        <>
          <path d="M24 13C19 4 7 1 5 7c-2 5 6 9 19 6Z" />
          <path d="M24 13c5-9 17-12 19-6 2 5-6 9-19 6Z" />
          <path d="m22.5 15-6 12.5M25.5 15l6 12.5" />
          <ellipse cx="24" cy="13" rx="3" ry="2.6" />
        </>
      )}
    </svg>
  );
}

export function GiftLineArt({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 110" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 48h76v14H22z" />
      <path d="M27 62v40h66V62" />
      <path d="M55 48v54M65 48v54" />
      <path d="M60 48c-6-14-24-20-26-10-1.5 7 14 10 26 10Z" />
      <path d="M60 48c6-14 24-20 26-10 1.5 7-14 10-26 10Z" />
      <path d="M8 104c10-3 20-3 30 0M84 104c10-3 20-3 30 0" opacity=".6" />
      <path d="M104 22l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z" opacity=".7" />
      <path d="M16 30l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2 1.2-3Z" opacity=".55" />
    </svg>
  );
}

export function Scribble({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 200 18" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round">
      <path d="M3 11c34-6 80-8 120-6 26 1.3 48 3 74 1" />
      <path d="M24 15c40-4 96-5 150-2" strokeWidth="2" opacity=".7" />
    </svg>
  );
}

/** Satin ribbon and bow draped over a card's top-right corner. */
export function CornerRibbon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 160 140" aria-hidden="true">
      <defs>
        <linearGradient id="rb-band" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#b3262a" />
          <stop offset=".5" stopColor="#8f1a1d" />
          <stop offset="1" stopColor="#6e1215" />
        </linearGradient>
        <linearGradient id="rb-loop" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c6383b" />
          <stop offset="1" stopColor="#841719" />
        </linearGradient>
      </defs>
      <path d="M40 -6 L172 126 L172 96 L70 -6 Z" fill="url(#rb-band)" />
      <path d="M52 -6 L172 114" stroke="#d4575a" strokeWidth="1.2" opacity=".55" fill="none" />
      <g transform="translate(104 46) rotate(45)">
        <path d="M0 0 C -10 -24 -40 -30 -42 -12 C -44 2 -20 6 0 0 Z" fill="url(#rb-loop)" />
        <path d="M0 0 C 10 -24 40 -30 42 -12 C 44 2 20 6 0 0 Z" fill="url(#rb-loop)" />
        <path d="M-3 2 L -16 34 L -9 31 L -5 39 L 1 4 Z" fill="#8a181b" />
        <path d="M3 2 L 16 34 L 9 31 L 5 39 L -1 4 Z" fill="#7a1417" />
        <path d="M-30 -14 C -22 -18 -12 -14 -4 -4" stroke="#e07a7c" strokeWidth="1.4" fill="none" opacity=".5" />
        <path d="M30 -14 C 22 -18 12 -14 4 -4" stroke="#e07a7c" strokeWidth="1.4" fill="none" opacity=".5" />
        <ellipse cx="0" cy="-1" rx="7" ry="6" fill="#a42226" />
      </g>
    </svg>
  );
}
