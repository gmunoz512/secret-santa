import { useEffect } from "react";
import { Bow } from "../components/Art";
import { Link } from "../lib/router";

/** Screen 1: the deep-green front door. */
export function Splash() {
  useEffect(() => {
    document.title = "Santaclaude: plan your Secret Santa";
  }, []);
  return (
    <div className="splash">
      <div className="splash__content">
        <Bow className="splash__bow" />
        <h1 className="splash__brand" aria-label="Santaclaude">
          <span className="splash__script">Santa</span>
          <span className="splash__serif">claude</span>
        </h1>
        <p className="splash__tag">Plan, draw, and manage Secret Santa exchanges with your people.</p>
        <div className="splash__actions">
          <Link href="/signup" className="btn btn--red btn--large btn--pill btn--block">
            Get Started
          </Link>
          <Link href="/login" className="btn btn--ghost-light btn--large btn--pill btn--block">
            I Have an Account
          </Link>
        </div>
      </div>
      <div className="splash__art" aria-hidden="true">
        <img src="/img/splash.webp" alt="" width={1200} height={900} />
      </div>
    </div>
  );
}
