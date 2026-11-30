import { useEffect, useState } from "react";
import { Bow } from "../components/Art";
import { Sheet } from "../components/flow";
import { LostLinkForm } from "../components/LostLink";
import { OpenLink } from "../components/OpenLink";
import { Link } from "../lib/router";

/** Screen 1: the deep-green front door. */
export function Splash() {
  const [pasting, setPasting] = useState(false);
  const [lost, setLost] = useState(false);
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
          <Link href="/name" className="btn btn--red btn--large btn--pill btn--block">
            Get Started
          </Link>
          <button type="button" className="btn btn--ghost-light btn--large btn--pill btn--block" onClick={() => setPasting(true)}>
            Have a link? Paste it
          </button>
          <button type="button" className="splash__lost" onClick={() => setLost(true)}>
            Lost your link?
          </button>
        </div>
      </div>
      <div className="splash__art" aria-hidden="true">
        <img src="/img/splash.webp" alt="" width={1200} height={900} />
      </div>
      <Sheet open={pasting} onClose={() => setPasting(false)} title="Open a link">
        <OpenLink label="Paste an invite, personal invite or your private link" id="splash-open-link" autoFocus />
      </Sheet>
      <Sheet open={lost} onClose={() => setLost(false)} title="Lost your link?">
        <LostLinkForm onDone={() => setLost(false)} />
      </Sheet>
    </div>
  );
}
