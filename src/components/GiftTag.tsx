import { useId, useRef, useState, type PointerEvent, type ReactNode } from "react";

const COLS = 12, ROWS = 6, TOTAL = COLS * ROWS;
const TARGET = Math.ceil(TOTAL * .55);

/** Scratch only decorative foil. The recipient stays unmounted until reveal. */
function ScratchFoil({ onReveal }: { onReveal: () => void }) {
  const maskId = useId();
  const cells = useRef(new Set<number>());
  const last = useRef<{ x: number; y: number } | null>(null);
  const done = useRef(false);
  const [cleared, setCleared] = useState<number[]>([]);
  const scratch = (e: PointerEvent<HTMLSpanElement>) => {
    if (done.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = (e.clientX - rect.left) / rect.width * COLS;
    const y = (e.clientY - rect.top) / rect.height * ROWS;
    const previous = last.current ?? { x, y };
    const steps = Math.max(1, Math.ceil(Math.hypot(x - previous.x, y - previous.y) * 2));
    for (let s = 0; s <= steps; s++) {
      const px = previous.x + (x - previous.x) * s / steps;
      const py = previous.y + (y - previous.y) * s / steps;
      for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) {
        if (Math.hypot(col + .5 - px, row + .5 - py) <= 1.15) cells.current.add(row * COLS + col);
      }
    }
    last.current = { x, y };
    setCleared([...cells.current]);
    if (cells.current.size >= TARGET) { done.current = true; onReveal(); }
  };
  const progress = Math.min(100, Math.round(cleared.length / TARGET * 100));
  return <span className="tag__scratch-wrap">
    <span className="tag__scratch" data-testid="match-scratch" aria-hidden="true"
      onPointerDown={e => { if (!e.isPrimary || e.button !== 0) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); last.current = null; scratch(e); }}
      onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) scratch(e); }}
      onPointerUp={() => { last.current = null; }} onPointerCancel={() => { last.current = null; }} onLostPointerCapture={() => { last.current = null; }}>
      <span className="tag__scratch-under">Your secret match awaits ✦</span>
      <svg className="tag__scratch-foil" viewBox="0 0 240 120" preserveAspectRatio="none" focusable="false">
        <defs><mask id={maskId}><rect width="240" height="120" fill="white"/>{cleared.map(i => <circle key={i} cx={(i % COLS + .5) * 20} cy={(Math.floor(i / COLS) + .5) * 20} r="17" fill="black"/>)}</mask></defs>
        <g mask={`url(#${maskId})`}><rect width="240" height="120" rx="9" fill="#b29a65"/>
          {Array.from({length: 250}, (_, i) => <circle key={i} cx={(i * 73 + 11) % 240} cy={(i * 47 + 5) % 120} r={i % 3 === 0 ? 2.2 : 1.2} fill={["#fff2c9","#e2c583","#78684b","#c9b47d"][i % 4]} opacity=".9"/>)}
        </g>
      </svg>
    </span>
    <span className="tag__scratch-progress" aria-hidden="true"><span style={{width: `${progress}%`}}/></span>
    <span className="tag__hint">Rub to reveal your match</span>
  </span>;
}

type Props = {
  /** Big name on the tag ("To: …"). */
  to: ReactNode;
  from?: ReactNode;
  portrait?: ReactNode;
  /** When set, the tag starts face down and turns over on tap. */
  sealed?: boolean;
  onOpen?: () => void;
  sealLabel?: string;
  size?: "lg" | "md";
  scratch?: boolean;
};

/**
 * The paper gift tag is the app's one signature element: it is how you
 * find out who you drew. Face-down it shows a wax seal; tapping turns it over.
 * While sealed, the name is not in the page at all, so it can't be read by
 * peeking at the page source or through a rendering glitch.
 */
export function GiftTag({ to, from, portrait, sealed = false, onOpen, sealLabel = "Tap to turn over", size = "lg", scratch = false }: Props) {
  return (
    <div className={`tag tag--${size}`}>
      <div className="tag__inner">
        <svg className="tag__twine" viewBox="0 0 120 90" aria-hidden="true">
          <path d="M118 58 C 96 44, 64 34, 36 44 C 20 50, 9 62, 3 76" />
          <path d="M118 58 C 98 68, 76 80, 48 82 C 32 83, 20 86, 12 90" />
        </svg>
        <button
          type="button"
          className={`tag__card ${sealed ? "" : "is-open"}`}
          onClick={sealed ? (e) => { if (!scratch || e.detail === 0) onOpen?.(); } : undefined}
          aria-label={sealed ? sealLabel : undefined}
          tabIndex={sealed ? 0 : -1}
          disabled={!sealed}
        >
          <span className="tag__face tag__face--front" aria-hidden={sealed}>
            <span className="tag__hole" />
            {!sealed && (
              <span className={`tag__body${portrait ? " tag__body--portrait" : ""}`}>
                {portrait && <span className="tag__portrait">{portrait}</span>}
                <span className="tag__to">
                  <span className="tag__prefix">To</span>
                  <span className="tag__name">{to}</span>
                </span>
                {from && <span className="tag__from">{from}</span>}
              </span>
            )}
          </span>
          <span className="tag__face tag__face--back" aria-hidden={!sealed}>
            <span className="tag__hole" />
            {scratch && sealed && onOpen ? <ScratchFoil onReveal={onOpen}/> : <><span className="tag__seal">
              <svg viewBox="0 0 40 40" aria-hidden="true">
                <path d="M20 6 L27 17 H23 L30 27 H22 V33 H18 V27 H10 L17 17 H13 Z" />
              </svg>
            </span>
            <span className="tag__hint">{sealLabel}</span></>}
          </span>
        </button>
      </div>
      {sealed && scratch && <button type="button" className="link-button tag__scratch-skip" onClick={onOpen}>Reveal without scratching</button>}
    </div>
  );
}
