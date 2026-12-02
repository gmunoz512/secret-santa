/** Decorative, one-pass holiday animation. No scripts or animation libraries. */
function Reindeer({ x, y }: { x: number; y: number }) {
  return <g transform={`translate(${x} ${y})`}>
    <path d="M3 16C5 11 16 11 22 14L26 6l5-1 3 4-5 3-3 11-6 2-15-3-3-5Z" fill="currentColor"/>
    <path d="m4 15-4-5 1 7M27 6l-3-6m3 5 3-5m-5 2-4-1m9 2 3-3" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="m8 20-6 7-7 1m17-7 4 8 7-2m-1-7 7 4 6-4m-17 2-4 8-7 1" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    <circle cx="30" cy="8" r=".7" fill="#f5efe4"/>
  </g>;
}

export function SantaFlight() {
  return <div className="home__divider santa-flight" aria-hidden="true">
    <div className="santa-flight__track">
      <svg className="santa-flight__art" viewBox="0 0 192 48" fill="currentColor" focusable="false" aria-hidden="true">
        <g className="santa-flight__sparkles">
          <path d="m6 16 1.3 4.7L12 22l-4.7 1.3L6 28l-1.3-4.7L0 22l4.7-1.3ZM20 5l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" opacity=".65"/>
          <circle cx="16" cy="33" r="1.5" opacity=".6"/>
          <circle cx="2" cy="37" r="1" opacity=".45"/>
        </g>
        <g className="santa-flight__team">
          <path d="M26 25c-7-10 1-16 8-12 7-1 12 6 12 13Z" opacity=".85"/>
          <path d="M43 25c-1-6 0-11 5-13 6-2 11 4 10 11l10 1 5-5 3 2-7 7H53l-2 2H41Z"/>
          <circle cx="53" cy="11" r="5.3"/>
          <path d="m47 9 2-6 6-2 7 6-6-2-1 4Z"/>
          <circle cx="62" cy="7" r="1.8"/>
          <path d="M47 12q3 8 9 4l-3-4Z" fill="#f5efe4"/>
          <path d="M24 26h44q7 0 11-9h4c-2 10-8 16-18 17H35q-10 0-11-8Z"/>
          <path d="M29 38h45q9 0 13-8M37 33v5m26-5v5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"/>
          <path d="M72 23Q88 12 106 22T152 17" fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round"/>
          <Reindeer x={99} y={8}/>
          <Reindeer x={148} y={3}/>
        </g>
      </svg>
    </div>
  </div>;
}
