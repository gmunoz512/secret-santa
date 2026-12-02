import { type ReactNode } from "react";
import { signOut, useAccount } from "../auth/account";
import { useGroups } from "../lib/groups";
import { Link, useLocation } from "../lib/router";
import { getDisplayName, initials } from "../lib/saved";
import { Bow, GiftLineArt } from "./Art";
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

function Wordmark({ bow = "line" }: { bow?: "line" | "red" }) {
  return (
    <span className={`wordmark wordmark--${bow}`}>
      <Bow className="wordmark__bow" filled={bow === "red"} />
      <span className="wordmark__text">Santacló<span className="brand-period" aria-hidden="true">.</span></span>
    </span>
  );
}

function Bell() {
  const { groups } = useGroups();
  const unread = (groups ?? []).filter((g) => g.unread > 0);
  return (
    <Popover
      label={unread.length ? `${unread.length} exchange${unread.length > 1 ? "s" : ""} with new messages` : "Notifications"}
      className="bell"
      button={
        <span className="round-btn">
          <Icon name="bell" />
          {unread.length > 0 && <span className="bell__dot" />}
        </span>
      }
    >
      {(close) => (
        <div className="menu">
          <p className="menu__title">Messages</p>
          {unread.length === 0 ? (
            <p className="menu__empty">You're all caught up. New anonymous messages show up here.</p>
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
  const { email, admin } = useAccount();
  // Signed out, the device's saved name is not an identity: generic icon, no name.
  const name = email ? getDisplayName() : "";
  const ini = email ? initials(name) || email.slice(0, 2).toUpperCase() : "";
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
            {email ? name || email : "Guest · Not signed in"}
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
          {admin && <AccountMode admin={false} onNavigate={close} />}
          {email ? (
            <button type="button" className="menu__item" onClick={() => { close(); signOut(); }}>
              <Icon name="user" />
              <span>Sign out <small>{email}</small></span>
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
          <Bow className="sidebar__bow" />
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
            <Wordmark bow="red" />
          </Link>
          <div className="topbar__actions">
            <Bell />
            <Avatar />
          </div>
        </header>
        <main className="content" id="main-content" tabIndex={-1}>{children}</main>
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
