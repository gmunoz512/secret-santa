import { useState } from "react";
import { OpenLink } from "../components/OpenLink";
import { SavedGroupsSection } from "../components/SavedGroups";
import { Sheet } from "../components/flow";
import { accountGreetingName, prioritizeHomeExchanges } from "../lib/home";
import { HomeExchanges } from "../components/HomeExchanges";
import { Flor } from "../components/Flor";
import { WishlistPrompt } from "../components/WishlistPrompt";
import { Icon } from "../components/Icon";
import { Shell } from "../components/Shell";
import { Link } from "../lib/router";
import { useGroups } from "../lib/groups";
import { useAccount } from "../auth/account";

/** Screen 4: festive artwork for everyone, existing exchanges first. */
export function Home() {
  const { groups, reload } = useGroups();
  const { email, pendingEmail } = useAccount();
  const [pasting, setPasting] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const rows = prioritizeHomeExchanges(groups ?? []);
  const name = accountGreetingName(rows, email);
  const offline = rows.some((g) => g.state === "offline");

  return (
    <Shell>
      <section className="home">
        <div className="home__intro">
          {email && <p className="home__hi">Welcome back{name ? `, ${name}` : ""}!</p>}
          {pendingEmail && <>
            <p className="home__hi">Welcome to Santacló!</p>
            <div className="home__notice" role="status"><span>Your account setup is pending email verification. You can start exploring now.</span> <Link href="/settings" className="btn btn--outline btn--small">Verify email</Link></div>
          </>}
          <div className="home__hello home__hello--festive">
            <h1 className="visually-hidden">Ho ho ho!</h1>
            <p className="muted">Invite your group, draw names, and share wishlists.</p>
          </div>
        </div>

        <WishlistPrompt groups={groups} />

        {(groups === null || rows.length > 0) && <section className="home__list" aria-labelledby="home-exchanges-title" aria-busy={groups === null}>
          <div className="section-head">
            <h2 id="home-exchanges-title" className="section-head__title section-head__title--sm">Your exchanges</h2>
            {rows.length > 0 && <Link href="/exchanges" className="see-all">See all <Icon name="chevronRight" size={16} /></Link>}
          </div>
          {groups === null ? <div className="home__notice" role="status">Loading your exchanges…</div> : <HomeExchanges groups={rows} limit={3} />}
          {offline && <div className="home__notice" role="status"><span>Some exchanges couldn't load.</span><button type="button" className="btn btn--outline btn--small" disabled={retrying} onClick={async () => { setRetrying(true); try { await reload(); } finally { setRetrying(false); } }}>{retrying ? "Retrying…" : "Try again"}</button></div>}
        </section>}

        <SavedGroupsSection />

        <section className="home__start" aria-labelledby="home-start-title">
          <div className="festive-heading"><h2 id="home-start-title" className="section-head__title section-head__title--sm">{rows.length ? "Start another exchange" : "Start an exchange"}</h2><span className="festive-heading__rule" aria-hidden="true" /></div>
          <div className="home__cards">
            <Link href="/new/occasion" className="start-card start-card--red">
              <span className="start-card__icon"><Icon name="gift" size={26} /></span>
              <span className="start-card__text">
                <span className="start-card__row">
                  <span className="start-card__title">Create New Exchange</span>
                  <Icon name="chevronRight" size={20} className="start-card__chev" />
                </span>
                <span className="start-card__sub">Customize the date, budget, rules and theme.</span>
              </span>
            </Link>
            <Link href="/quick" className="start-card start-card--photo">
              <img src="/img/quickstart.webp" alt="" className="start-card__bg" width={1024} height={576} loading="lazy" decoding="async" />
              <span className="start-card__shade" />
              <span className="start-card__icon"><Icon name="santaHat" size={30} /></span>
              <span className="start-card__text">
                <span className="start-card__row">
                  <span className="start-card__title">Quick Start Secret Santa</span>
                  <Icon name="chevronRight" size={20} className="start-card__chev" />
                </span>
                <span className="start-card__sub">Christmas defaults. Just a few fields to get started.</span>
              </span>
            </Link>
          </div>
        </section>
        <div className="home__divider festive-heading__rule" aria-hidden="true" />
        <section className="home__join festive-invite" aria-label="Open an invitation">
          <div className="festive-invite__art" aria-hidden="true"><Icon name="sparkle" size={23} /><Flor /><Icon name="sparkle" size={23} /></div>
          <h2>{groups !== null && rows.length === 0 ? "No exchanges yet" : "Already invited?"}</h2>
          <p>If someone invited you, open their link.</p>
          <button type="button" className="btn btn--green btn--pill festive-glass-green" onClick={() => setPasting(true)}><Icon name="link" size={22} /><span>Open an invite or private link</span><Icon name="arrowRight" size={20} /></button>
        </section>
      </section>
      <Sheet open={pasting} onClose={() => setPasting(false)} title="Open a link">
        <OpenLink id="home-open-link" autoFocus />
      </Sheet>
    </Shell>
  );
}
