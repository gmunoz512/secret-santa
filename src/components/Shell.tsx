import type { ReactNode } from "react";
import { useGroups } from "../lib/groups";
import { Link, useLocation } from "../lib/router";
import { getDisplayName, initials } from "../lib/saved";
import { Bow, GiftLineArt } from "./Art";
import { Icon, type IconName } from "./Icon";
import { Popover } from "./Popover";
import { Toaster } from "./Toast";

type NavKey = "home" | "groups" | "wishes" | "settings";
const NAV: { key: NavKey; href: string; label: string; short: string; icon: IconName }[] = [
  { key: "home", href: "/", label: "Home", short: "Home", icon: "home" },
  { key: "groups", href: "/groups", label: "My Groups", short: "Groups", icon: "layers" },
  { key: "wishes", href: "/wishes", label: "Wishes", short: "Wishes", icon: "heart" },
  { key: "settings", href: "/settings", label: "Settings", short: "Settings", icon: "gear" },
];

function activeNav(path: string): NavKey {
  if (path.startsWith("/groups") || path.startsWith("/p/") || path.startsWith("/join") || path === "/new") return "groups";
  if (path.startsWith("/wishes")) return "wishes";
  if (path.startsWith("/settings")) return "settings";
  return "home";
}

export function Wordmark({ bow = "line" }: { bow?: "line" | "red" }) {
  return (
    <span className={`wordmark wordmark--${bow}`}>
      <Bow className="wordmark__bow" filled={bow === "red"} />
      <span className="wordmark__text">Santaclaude</span>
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
              <Link key={g.saved.token} href={`/p/${g.saved.token}?tab=match`} className="menu__item" onClick={close}>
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
  const name = getDisplayName();
  const ini = initials(name);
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
          <p className="menu__title">{name || "Not named yet"}</p>
          <Link href="/groups" className="menu__item" onClick={close}>
            <Icon name="layers" />
            <span>My groups</span>
          </Link>
          <Link href="/settings" className="menu__item" onClick={close}>
            <Icon name="gear" />
            <span>{name ? "Settings" : "Set your name"}</span>
          </Link>
        </div>
      )}
    </Popover>
  );
}

export function Shell({ children }: { children: ReactNode; wide?: boolean }) {
  const { path } = useLocation();
  const active = activeNav(path);

  return (
    <div className="app">
      <aside className="sidebar" aria-label="Main">
        <div className="sidebar__inner">
        <Link href="/" className="sidebar__brand" aria-label="Santaclaude home">
          <Bow className="sidebar__bow" />
          <span className="sidebar__word">Santaclaude</span>
        </Link>
        <nav className="sidebar__nav">
          {NAV.map((n) => (
            <Link key={n.key} href={n.href} className="sidebar__link" aria-current={active === n.key ? "page" : undefined}>
              <Icon name={n.icon} />
              {n.label}
            </Link>
          ))}
        </nav>
        <GiftLineArt className="sidebar__art" />
        </div>
      </aside>

      <div className="app__main">
        <header className="topbar">
          <Link href="/" className="topbar__brand" aria-label="Santaclaude home">
            <Wordmark bow="red" />
          </Link>
          <div className="topbar__actions">
            <Bell />
            <Avatar />
          </div>
        </header>
        <main className="content">{children}</main>
      </div>

      <nav className="tabbar" aria-label="Main">
        {NAV.map((n) => (
          <Link key={n.key} href={n.href} className="tabbar__link" aria-current={active === n.key ? "page" : undefined}>
            <Icon name={n.icon} size={22} />
            <span>{n.short}</span>
          </Link>
        ))}
      </nav>
      <Toaster />
    </div>
  );
}
