import type { ReactNode } from "react";

/** Shared festive page header: art, serif title, gold rule, optional action, subtitle.
 * One component for Exchanges, Gift Guide, Wishlist and People so alignment cannot drift. */
export function FestiveHeader({ art, artWidth, artHeight, title, subtitle, className, action }: {
  art: string;
  artWidth: number;
  artHeight: number;
  title: string;
  subtitle: string;
  className?: string;
  action?: ReactNode;
}) {
  return (
    <header className={`gg-head gg-head--festive${className ? ` ${className}` : ""}`}>
      <img className="gg-head__art" src={art} width={artWidth} height={artHeight} alt="" />
      <div className="gg-head__copy">
        <div className="festive-heading">
          <h1 className="gg-title">{title}</h1>
          <span className="festive-heading__rule" aria-hidden="true" />
          {action}
        </div>
        <p className="muted gg-sub">{subtitle}</p>
      </div>
    </header>
  );
}
