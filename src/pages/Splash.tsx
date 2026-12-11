import { useEffect, useState } from "react";
import { DesktopEntryHeader, EntryArtwork, useEntryTheme, useWideEntry } from "../components/EntryArtwork";
import { Icon } from "../components/Icon";
import { Sheet } from "../components/flow";
import { LostLinkForm } from "../components/LostLink";
import { OpenLink } from "../components/OpenLink";
import { Link } from "../lib/router";
import { signedInEmail } from "../auth/session";
import { clearGuestLinks, isOnboarded } from "../lib/saved";

export function Splash() {
  useEntryTheme();
  const [pasting, setPasting] = useState(false);
  const [lost, setLost] = useState(false);
  const [artFailed, setArtFailed] = useState(false);
  const wide = useWideEntry();
  const [returning] = useState(() => isOnboarded() || !!signedInEmail());
  const [signedIn] = useState(() => !!signedInEmail());
  useEffect(() => {
    document.title = "Santaclo: plan your Secret Santa";
    // Exchanges remembered on this device survive a visit to the front page.
    clearGuestLinks({ keepDevice: true });
    if (!signedInEmail()) sessionStorage.removeItem("santaclaude:wizard");
  }, []);
  const exact = !wide && !signedIn && !artFailed;
  return (
    <main className={`entry-screen entry-screen--welcome${exact ? " entry-screen--exact" : wide ? " desktop-entry" : " entry-screen--continuous"}`}>
      {exact ? (
        <div className="welcome-reference">
          <h1 className="welcome-reference__art"><img src="/img/welcome-exact.webp" width={780} height={1170} alt="Santacló. Secret Santa" fetchPriority="high" onError={() => setArtFailed(true)} /></h1>
          <p className="visually-hidden">Plan an exchange, draw names, and share wish lists with your group.</p>
          {/* Native keyboard/touch controls aligned to the approved artwork. */}
          <div className="splash__actions welcome-reference__actions">
            <Link href={returning ? "/home" : "/name"} className="welcome-reference__target welcome-reference__start">Get Started</Link>
            <Link href="/signin" className="welcome-reference__target welcome-reference__signin">Sign in</Link>
            <button type="button" className="welcome-reference__target welcome-reference__paste" onClick={() => setPasting(true)}>Have a link? Paste it</button>
            <button type="button" className="welcome-reference__target welcome-reference__lost" onClick={() => setLost(true)}>Lost your link?</button>
            <em className="welcome-reference__lost-joke">Po te jodite</em>
          </div>
        </div>
      ) : <div className={`entry-screen__frame${wide ? " desktop-entry__frame" : ""}`}>
        {wide && <DesktopEntryHeader />}
        {wide ? <div className="desktop-entry__art desktop-entry__art--welcome"><EntryArtwork variant="welcome" /><img className="entry-screen__gifts" src="/img/welcome-gifts.webp" alt="" width={780} height={270} /></div> : <EntryArtwork variant="welcome" />}
        <div className={`entry-screen__body${wide ? " desktop-entry__body" : ""}`}>
          {wide && <><h2 className="desktop-entry__headline">Make Your Holiday<br />Exchange <em>Magical</em></h2><div className="desktop-entry__rule" aria-hidden="true"><Icon name="sparkle" size={24} /></div></>}
          <p className="entry-screen__tagline">Plan an exchange, draw names,<br className="entry-screen__break" /> and share wishlists with your group.</p>
          <div className="splash__actions entry-screen__actions">
            {/* Public entry always requires an explicit choice. */}
            <Link href={returning ? "/home" : "/name"} className="btn btn--red btn--large btn--pill entry-screen__primary">
              {signedIn ? "Open Home" : "Get Started"} <Icon name="arrowRight" size={22} />
            </Link>
            {!signedIn && <Link href="/signin" className="btn btn--green btn--large btn--pill entry-screen__secondary">Sign in</Link>}
            <div className="entry-screen__links">
              <button type="button" onClick={() => setPasting(true)}><Icon name="link" size={19} /> Have a link? Paste it</button>
              <span aria-hidden="true" className="entry-screen__divider" />
              <button type="button" className="entry-screen__lost" onClick={() => setLost(true)}><span>Lost your link?</span><em>Po te jodite</em></button>
            </div>
          </div>
        </div>
        {!wide && <img className="entry-screen__gifts" src="/img/welcome-gifts.webp" alt="" width={780} height={270} />}
      </div>}
      <Sheet open={pasting} onClose={() => setPasting(false)} title="Open a link">
        <OpenLink label="Paste an invite, personal invite or your private link" id="splash-open-link" autoFocus />
      </Sheet>
      <Sheet open={lost} onClose={() => setLost(false)} title="Lost your link?">
        <LostLinkForm onDone={() => setLost(false)} />
      </Sheet>
    </main>
  );
}
