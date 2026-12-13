import { daysUntil } from "./format";
import type { Group } from "./groups";
import { matchRevealKey } from "./revealKey";
import { deviceKey, isRevealed } from "./saved";

/**
 * Bell notifications are derived from exchange state, not stored server-side.
 * Each carries the time of the event it reports: the draw time for a match,
 * the start of the seven-day window for a countdown, and the latest incoming
 * message time for chat. Read and dismissed state is kept on this device,
 * keyed by a fingerprint of the exchange link, never the link itself.
 * Dismissing removes that exact event; a later distinct event gets a new id.
 */
export type NotificationItem = {
  id: string;
  href: string;
  icon: "gift" | "calendar" | "message";
  title: string;
  body: string;
  /** Event time, epoch milliseconds. */
  at: number;
  unread: boolean;
};

const READ_KEY = "santaclo:notification-read";
const DISMISSED_KEY = "santaclo:notification-dismissed";
const FIRST_SEEN_KEY = "santaclo:notification-first-seen";

function readStore(key: string): Record<string, number> {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "null");
    return data && typeof data === "object" && !Array.isArray(data) ? data : {};
  } catch {
    return {};
  }
}

export function notificationReadIds(): Set<string> {
  return new Set(Object.keys(readStore(READ_KEY)));
}

export function notificationDismissedIds(): Set<string> {
  return new Set(Object.keys(readStore(DISMISSED_KEY)));
}

export function dismissNotification(id: string, now = Date.now()) {
  try {
    const store = readStore(DISMISSED_KEY);
    store[id] ??= now;
    localStorage.setItem(DISMISSED_KEY, JSON.stringify(store));
  } catch { /* private mode: dismissal lasts for this visit only */ }
}

export function markNotificationsRead(ids: string[], now = Date.now()) {
  if (!ids.length) return;
  try {
    const store = readStore(READ_KEY);
    for (const id of ids) store[id] ??= now;
    localStorage.setItem(READ_KEY, JSON.stringify(store));
  } catch { /* private mode: read state lasts for this visit only */ }
}

/** First time this device saw an event with no source timestamp; persisted so it never resets to "now". */
export function notificationFirstSeen(id: string, now = Date.now()): number {
  const store = readStore(FIRST_SEEN_KEY);
  if (typeof store[id] === "number") return store[id];
  try {
    store[id] = now;
    localStorage.setItem(FIRST_SEEN_KEY, JSON.stringify(store));
  } catch { /* ignore */ }
  return now;
}

/** Facebook-style relative time: "Just now", "5m ago", "3h ago", "Yesterday", "6d ago", then a date. */
export function relativeTimeLabel(at: number, now = new Date()): string {
  const diff = now.getTime() - at;
  if (!Number.isFinite(at) || diff < 60_000) return "Just now";
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(diff / 3_600_000);
  if (hours < 24) return `${hours}h ago`;
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((day(now) - day(new Date(at))) / 86_400_000);
  if (days <= 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return new Date(at).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    ...(new Date(at).getFullYear() !== now.getFullYear() ? { year: "numeric" as const } : {}),
  });
}

export function buildNotifications(
  groups: Group[],
  readIds: Set<string>,
  now = new Date(),
  firstSeen: (id: string) => number = (id) => notificationFirstSeen(id, now.getTime()),
  dismissedIds: Set<string> = new Set(),
): NotificationItem[] {
  const items: NotificationItem[] = [];
  for (const g of groups) {
    const view = g.view;
    if (!view) continue;
    const scope = deviceKey(g.saved.token);
    const title = view.exchange.name;

    if (view.giftee) {
      const drawnAt = view.exchange.drawn_at ? Date.parse(view.exchange.drawn_at) : NaN;
      const id = `${scope}:match:${view.exchange.drawn_at ?? "undated"}`;
      items.push({
        id,
        href: `/p/${g.saved.token}/match`,
        icon: "gift",
        title,
        body: "Your match is ready",
        at: Number.isFinite(drawnAt) ? drawnAt : firstSeen(id),
        unread: !readIds.has(id) && !isRevealed(g.saved.token, matchRevealKey(g.saved.token, view)),
      });
    }

    const days = daysUntil(view.exchange.exchange_date, now);
    if (days !== null && days >= 0 && days <= 7 && view.exchange.exchange_date) {
      const [y, m, d] = view.exchange.exchange_date.split("-").map(Number);
      // Each countdown day is its own event, so dismissing today's reminder
      // does not suppress tomorrow's. It starts at local midnight that day.
      const at = new Date(y, m - 1, d - days).getTime();
      const id = `${scope}:upcoming:${view.exchange.exchange_date}:${days}`;
      items.push({
        id,
        href: `/p/${g.saved.token}`,
        icon: "calendar",
        title,
        body: days === 0 ? "Exchange today" : days === 1 ? "Exchange tomorrow" : `Exchange in ${days} days`,
        at,
        unread: !readIds.has(id),
      });
    }

    if (g.unread > 0) {
      const incoming = [...(view.giftee?.thread ?? []), ...(view.santa?.thread ?? [])].filter((msg) => !msg.mine);
      const latest = incoming.reduce((best, msg) => Math.max(best, Date.parse(msg.created_at) || 0), 0);
      const id = `${scope}:messages:${latest}:${g.unread}`;
      items.push({
        id,
        href: `/p/${g.saved.token}/chat`,
        icon: "message",
        title,
        body: `${g.unread} new message${g.unread > 1 ? "s" : ""}`,
        at: latest || firstSeen(id),
        unread: !readIds.has(id),
      });
    }
  }
  return items.filter((item) => !dismissedIds.has(item.id)).sort((a, b) => b.at - a.at);
}
