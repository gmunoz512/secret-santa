import { type ReactNode } from "react";
import { signOut, useAccount } from "../auth/account";
import { useGroups } from "../lib/groups";
import { Link, useLocation } from "../lib/router";
import { daysUntil } from "../lib/format";
import { upcomingLabel } from "../lib/engagement";
import { matchRevealKey } from "../lib/revealKey";
import { isRevealed, getDisplayName } from "../lib/saved";
import { GiftLineArt } from "./Art";
import { Flor } from "./Flor";
import { AccountMode } from "./AccountMode";
import { Icon, type IconName } from "./Icon";
import { Popover } from "./Popover";
import { Toaster } from "./Toast";

type NavKey = "home" | "exchanges" | "gifts" | "wishes" | "people" | "settings";
const NAV: { key: NavKey; href: string; label: string; icon: IconName }[] = [
  { key: "home", href: "/home", label: "Home", icon: "home" },
  { key: "exchanges", href: "/exchanges", label: "Exchanges", icon: "gift" },
  { key: "gifts", href: "/gifts", label: "Gift Guide", icon: "bag" },
  { key: "wishes", href: "/wishes", label: "Wishlist", icon: "heart" },
  { key: "people", href: "/people", label: "People", icon: "users" },
];

function activeNav(path: string): NavKey {
  if (/^\/(exchanges|groups|p|join|claim|new|ready|quick)(\/|$)/.test(path)) return "exchanges";
  if (path.startsWith("/gifts") || path.startsWith("/ideas")) return "gifts";
  if (path.startsWith("/wishes")) return "wishes";
  if (path.startsWith("/people")) return "people";
  if (path.startsWith("/settings")) return "settings";
  return "home";
}

export function Wordmark({floral=true}:{floral?:boolean}) {
  return (
    <span className="wordmark">
      {floral && <Flor className="wordmark__flor" />}
      <span className="wordmark__text">Santacló<span className="brand-period" aria-hidden="true">.</span></span>
    </span>
  );
}

function Bell() {
  const { groups } = useGroups();
  const unread = (groups ?? []).filter((g) => g.unread > 0);
  const matches = (groups ?? []).filter(g => g.view?.giftee && !isRevealed(g.saved.token,matchRevealKey(g.saved.token,g.view)));
  const upcoming = (groups ?? []).filter(g => { const days = daysUntil(g.view?.exchange.exchange_date); return days !== null && days >= 0 && days <= 7; });
  const hasUpdates = unread.length + matches.length + upcoming.length > 0;
  return (
    <Popover
      label="Notifications"
      className="bell"
      button={
        <span className="round-btn">
          <Icon name="bell" />
          {hasUpdates && <span className="bell__dot" />}
        </span>
      }
    >
      {(close) => (
        <div className="menu">
          <p className="menu__title">Notifications</p>
          {matches.map(g => <Link key={`match-${g.saved.token}`} href={`/p/${g.saved.token}/match`} className="menu__item" onClick={close}><Icon name="gift" /><span><strong>{g.view?.exchange.name}</strong><small>Your match is ready</small></span></Link>)}
          {upcoming.map(g => <Link key={`date-${g.saved.token}`} href={`/p/${g.saved.token}`} className="menu__item" onClick={close}><Icon name="calendar" /><span><strong>{g.view?.exchange.name}</strong><small>{upcomingLabel(g.view?.exchange.exchange_date)}</small></span></Link>)}
          {!hasUpdates ? (
            <p className="menu__empty">You’re all caught up. Matches, upcoming exchanges and messages appear here.</p>
          ) : (
            unread.map((g) => (
              <Link key={g.saved.token} href={`/p/${g.saved.token}/chat`} className="menu__item" onClick={close}>
                <Icon name="message" />
                <span>
                  <strong>{g.view?.exchange.name}</strong>
                  <small>
                    {g.unread} new message{g.unread > 1 ? "s" : ""}
                  </small>
                </span>
              </Link>
            ))
          )}
        </div>
      )}
    </Popover>
  );
}

function Avatar() {
  useGroups(); // re-render when device data (like your name) changes
  const { email, pendingEmail, admin } = useAccount();
  // Signed out, the device's saved name is not an identity: generic icon, no name.
  const name = email ? getDisplayName() : "";
  const accountEmail = email ?? pendingEmail?.email;
  const ini = accountEmail ? Array.from(name.trim() || accountEmail)[0]?.toUpperCase() ?? "" : "";
  return (
    <Popover
      label="Your menu"
      className="avatar"
      button={
        <span className="avatar__btn">
          <span className="avatar__circle">{ini || <Icon name="user" size={18} />}</span>
          <Icon name="chevronDown" size={16} className="avatar__chev" />
        </span>
      }
    >
      {(close) => (
        <div className="menu">
          <p className="menu__title">
            {email ? name || email : pendingEmail ? pendingEmail.email : "Guest · Not signed in"}
          </p>
          <Link href="/exchanges" className="menu__item" onClick={close}>
            <Icon name="gift" />
            <span>My exchanges</span>
          </Link>
          <Link href="/privacy" className="menu__item" onClick={close}><Icon name="link" /><span>Privacy &amp; data use</span></Link>
          <Link href="/settings" className="menu__item" onClick={close}>
            <Icon name="gear" />
            <span>{getDisplayName() ? "Settings" : "Set your name"}</span>
          </Link>
          {pendingEmail && <Link href="/settings" className="menu__item" onClick={close}><Icon name="gear" /><span>Email verification pending <small>Verify email or resend link</small></span></Link>}
          {admin && <AccountMode admin={false} onNavigate={close} />}
          {accountEmail ? (
            <button type="button" className="menu__item" onClick={() => { close(); signOut(); }}>
              <Icon name="user" />
              <span>{email ? "Sign out" : "Exit account setup"} <small>{accountEmail}</small></span>
            </button>
          ) : (
            <>
              <Link href="/signin" className="menu__item" onClick={close}>
                <Icon name="user" /><span>Sign in</span>
              </Link>
              <Link href="/signin?mode=create" className="menu__item" onClick={close}>
                <Icon name="plus" /><span>Create account <small>Optional</small></span>
              </Link>
            </>
          )}
        </div>
      )}
    </Popover>
  );
}

/**
 * chrome (phone only; desktop always shows the sidebar):
 *  full = top bar + bottom tabs, back = page draws its own back header + bottom tabs,
 *  bare = nothing (wizard steps with their own sticky button).
 */
export function Shell({ children, chrome = "full" }: { children: ReactNode; chrome?: "full" | "back" | "bare" }) {
  const { path } = useLocation();
  const active = activeNav(path);

  return (
    <div className={`app app--${chrome}`}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <aside className="sidebar" aria-label="Main">
        <div className="sidebar__inner">
        <Link href="/home" className="sidebar__brand" aria-label="Santaclo home">
          <Flor className="sidebar__flor" />
          <span className="sidebar__word">Santacló<span className="brand-period" aria-hidden="true">.</span></span>
        </Link>
        <nav className="sidebar__nav">
          {NAV.map((n) => (
            <Link key={n.key} href={n.href} className="sidebar__link" aria-current={active === n.key ? "page" : undefined}>
              <Icon name={n.icon} />
              {n.label}
            </Link>
          ))}
        </nav>
        <Link href="/settings" className="sidebar__link sidebar__link--foot" aria-current={active === "settings" ? "page" : undefined}>
          <Icon name="gear" />
          Settings
        </Link>
        <GiftLineArt className="sidebar__art" />
        </div>
      </aside>

      <div className="app__main">
        <header className="topbar">
          <Link href="/home" className="topbar__brand" aria-label="Santaclo home">
            <Wordmark />
          </Link>
          <div className="topbar__actions">
            <Bell />
            <Avatar />
          </div>
        </header>
        <main className="content" id="main-content" tabIndex={-1}>{children}</main>
        {chrome === "full" && (
          <footer className="site-footer">
            <span className="site-footer__brand">Santacló<span className="brand-period" aria-hidden="true">.</span></span>
            <nav aria-label="About Santaclo">
              <Link href="/about">About</Link>
              <Link href="/privacy">Privacy</Link>
              <Link href="/help">Help</Link>
            </nav>
          </footer>
        )}
      </div>

      <nav className="tabbar" aria-label="Main">
        {NAV.map((n) => (
          <Link key={n.key} href={n.href} className="tabbar__link" aria-current={active === n.key ? "page" : undefined}>
            <Icon name={n.icon} size={22} />
            <span>{n.label}</span>
          </Link>
        ))}
      </nav>
      <Toaster />
    </div>
  );
}
