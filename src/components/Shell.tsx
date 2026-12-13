import { useMemo, useState, type ReactNode } from "react";
import { signOut, useAccount } from "../auth/account";
import { useGroups } from "../lib/groups";
import { Link, useLocation } from "../lib/router";
import { buildNotifications, dismissNotification, markNotificationsRead, notificationDismissedIds, notificationReadIds, relativeTimeLabel } from "../lib/notifications";
import { getDisplayName } from "../lib/saved";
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
  const [readIds, setReadIds] = useState<Set<string>>(() => notificationReadIds());
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() => notificationDismissedIds());
  // Unread dots shown for this opening, captured before opening marks them read.
  const [shownUnread, setShownUnread] = useState<Set<string>>(new Set());
  const items = useMemo(
    () => buildNotifications(groups ?? [], readIds, new Date(), undefined, dismissedIds),
    [groups, readIds, dismissedIds],
  );
  const hasUnread = items.some((item) => item.unread);
  const dismiss = (id: string) => {
    dismissNotification(id);
    setDismissedIds(notificationDismissedIds());
    setShownUnread((shown) => {
      const next = new Set(shown);
      next.delete(id);
      return next;
    });
  };
  const markAllRead = () => {
    setShownUnread(new Set(items.filter((item) => item.unread).map((item) => item.id)));
    if (!hasUnread) return;
    markNotificationsRead(items.map((item) => item.id));
    setReadIds(notificationReadIds());
  };
  return (
    <Popover
      label="Notifications"
      className="bell"
      onOpen={markAllRead}
      button={
        <span className="round-btn">
          <Icon name="bell" />
          {hasUnread && <span className="bell__dot" />}
        </span>
      }
    >
      {(close) => (
        <div className="menu">
          <p className="menu__title">Notifications</p>
          {items.length === 0 ? (
            <p className="menu__empty">You’re all caught up. Matches, upcoming exchanges and messages appear here.</p>
          ) : (
            items.map((item) => {
              const unread = shownUnread.has(item.id);
              return (
                <Link key={item.id} href={item.href} className={`menu__item${unread ? " menu__item--unread" : ""}`} onClick={() => { dismiss(item.id); close(); }}>
                  <Icon name={item.icon} />
                  <span>
                    <strong>{item.title}</strong>
                    <small>{item.body} · {relativeTimeLabel(item.at)}</small>
                  </span>
                  {unread && <span className="menu__unread-dot" aria-label="Unread" />}
                </Link>
              );
            })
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
          <Link href="/about" className="menu__item" onClick={close}><Icon name="info" /><span>About</span></Link>
          <Link href="/help" className="menu__item" onClick={close}><Icon name="help" /><span>Help</span></Link>
          <Link href="/privacy" className="menu__item" onClick={close}><Icon name="link" /><span>Privacy &amp; data use</span></Link>
          <Link href="/exchanges" className="menu__item" onClick={close}>
            <Icon name="gift" />
            <span>My exchanges</span>
          </Link>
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
