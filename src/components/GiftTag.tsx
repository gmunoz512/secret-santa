import type { ReactNode } from "react";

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
};

/**
 * The paper gift tag is the app's one signature element: it is how you
 * find out who you drew. Face-down it shows a wax seal; tapping turns it over.
 * While sealed, the name is not in the page at all, so it can't be read by
 * peeking at the page source or through a rendering glitch.
 */
export function GiftTag({ to, from, portrait, sealed = false, onOpen, sealLabel = "Tap to turn over", size = "lg" }: Props) {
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
          onClick={sealed ? onOpen : undefined}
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
            <span className="tag__seal">
              <svg viewBox="0 0 40 40" aria-hidden="true">
                <path d="M20 6 L27 17 H23 L30 27 H22 V33 H18 V27 H10 L17 17 H13 Z" />
              </svg>
            </span>
            <span className="tag__hint">{sealLabel}</span>
          </span>
        </button>
      </div>
    </div>
  );
}
