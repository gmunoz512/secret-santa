import { useEffect, useState } from "react";
import { Bow } from "../components/Art";
import { Icon } from "../components/Icon";
import { Sheet } from "../components/flow";
import { LostLinkForm } from "../components/LostLink";
import { OpenLink } from "../components/OpenLink";
import { Link } from "../lib/router";
import { signedInEmail } from "../auth/session";
import { clearGuestLinks, isOnboarded } from "../lib/saved";

export function Splash() {
  const [pasting, setPasting] = useState(false);
  const [lost, setLost] = useState(false);
  const [returning] = useState(() => isOnboarded() || !!signedInEmail());
  const [signedIn] = useState(() => !!signedInEmail());
  useEffect(() => {
    document.title = "Santaclo: plan your Secret Santa";
    clearGuestLinks();
    if (!signedInEmail()) sessionStorage.removeItem("santaclaude:wizard");
  }, []);
  return () => window.clearTimeout(timer);
  }, [returning, pasting, lost]);
  return (
    <main className="splash">
      <div className="splash__frame">
        <div className="splash__brand wordmark">
          <Bow className="wordmark__bow" filled />
          <span>Secret Santa, <em>sorted.</em></span>
        </div>
        <div className="splash__intro">
          <h1><img src="/img/splash-wordmark.webp" alt="Santacló." width={1120} height={263} /></h1>
          <div className="splash__ornament" aria-hidden="true">
            <Bow className="splash__ornament-bow" />
          </div>
        </div>
        <div className="splash__art">
          <img
            src="/img/splash.webp"
            srcSet="/img/splash-sm.webp 680w, /img/splash.webp 1200w"
            sizes="(min-width: 1200px) 530px, (min-width: 960px) 46vw, (min-width: 560px) 520px, calc(100vw - 36px)"
            alt=""
            width={1200}
            height={1200}
            fetchPriority="high"
          />
        </div>
        <div className="splash__details">
          <p>Plan an exchange, draw names, and share wishlists with your group.</p>
          <div className="splash__actions">
            {/* Public entry always requires an explicit choice. */}
            <Link href={returning ? "/home" : "/name"} className="btn btn--green btn--large btn--pill">
              {signedIn ? "Open Home" : "Get Started"}
              <Icon name="arrowRight" size={20} />
            </Link>
            {!signedIn && <Link href="/signin" className="btn btn--red btn--large btn--pill">Sign in</Link>}
            <button type="button" className="btn btn--outline btn--large btn--pill" onClick={() => setPasting(true)}>
              Have a link? Paste it
              <Icon name="link" size={19} />
            </button>
            <button type="button" className="splash__lost" onClick={() => setLost(true)}>
              Lost your link?
            </button>
          </div>
        </div>
      </div>
      <Sheet open={pasting} onClose={() => setPasting(false)} title="Open a link">
        <OpenLink label="Paste an invite, personal invite or your private link" id="splash-open-link" autoFocus />
      </Sheet>
      <Sheet open={lost} onClose={() => setLost(false)} title="Lost your link?">
        <LostLinkForm onDone={() => setLost(false)} />
      </Sheet>
    </main>
  );
}
