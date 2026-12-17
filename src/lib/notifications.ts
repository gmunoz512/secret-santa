import { daysUntil } from "./format";
import type { Group } from "./groups";
import { matchRevealKey } from "./revealKey";
import { deviceKey, isRevealed } from "./saved";

/**
 * Bell notifications are derived from exchange state, not stored server-side.
 * Each carries the time of the event it reports: the draw time for a match,
 * the start of the seven-day window for a countdown, and the latest incoming
 * message time for chat. Read and dismissed state is kept on this device,
 * keyed by the stable participant id, so it survives reloads, sign-in
 * changes, and private-link rotation. Ids stored under the old link
 * fingerprint are still honored. Dismissing removes that exact event;
 * a later distinct event gets a new id.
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
    // Stable identity: the participant id never changes across reloads,
    // guest vs signed-in, or a rotated private link. The old link
    // fingerprint is kept as an alias so read/dismissed state stored
    // under it is still honored instead of the item popping back up.
    const scope = view.me.id ? `p:${view.me.id}` : deviceKey(g.saved.token);
    const legacyScope = deviceKey(g.saved.token);
    const title = view.exchange.name;
    const known = (set: Set<string>, id: string, legacyId: string) => set.has(id) || set.has(legacyId);

    if (view.giftee) {
      const drawnAt = view.exchange.drawn_at ? Date.parse(view.exchange.drawn_at) : NaN;
      // Normalize to epoch ms: the same instant in a different string
      // format must not become a new notification.
      const event = Number.isFinite(drawnAt) ? String(drawnAt) : "undated";
      const id = `${scope}:match:${event}`;
      const legacyId = `${legacyScope}:match:${view.exchange.drawn_at ?? "undated"}`;
      items.push({
        id,
        href: `/p/${g.saved.token}/match`,
        icon: "gift",
        title,
        body: "Your match is ready",
        at: Number.isFinite(drawnAt) ? drawnAt : firstSeen(id),
        unread: !known(readIds, id, legacyId) && view.giftee.thread.length === 0 && !isRevealed(g.saved.token, matchRevealKey(g.saved.token, view)),
      });
      if (known(dismissedIds, id, legacyId)) items.pop();
    }

    const days = daysUntil(view.exchange.exchange_date, now);
    if (days !== null && days >= 0 && days <= 7 && view.exchange.exchange_date) {
      const [y, m, d] = view.exchange.exchange_date.split("-").map(Number);
      // Each countdown day is its own event, so dismissing today's reminder
      // does not suppress tomorrow's. It starts at local midnight that day.
      const at = new Date(y, m - 1, d - days).getTime();
      const id = `${scope}:upcoming:${view.exchange.exchange_date}:${days}`;
      const legacyId = `${legacyScope}:upcoming:${view.exchange.exchange_date}:${days}`;
      if (!known(dismissedIds, id, legacyId)) items.push({
        id,
        href: `/p/${g.saved.token}`,
        icon: "calendar",
        title,
        body: days === 0 ? "Exchange today" : days === 1 ? "Exchange tomorrow" : `Exchange in ${days} days`,
        at,
        unread: !known(readIds, id, legacyId),
      });
    }

    if (g.unread > 0) {
      const incoming = [
        ...(view.giftee?.thread ?? []).map((msg) => ({ msg, tab: "giftee" as const })),
        ...(view.santa?.thread ?? []).map((msg) => ({ msg, tab: "santa" as const })),
      ].filter(({ msg }) => !msg.mine);
      const latestEntry = incoming.reduce<typeof incoming[number] | null>(
        (best, entry) => (!best || (Date.parse(entry.msg.created_at) || 0) >= (Date.parse(best.msg.created_at) || 0) ? entry : best), null);
      const latestMsg = latestEntry?.msg ?? null;
      const latest = latestMsg ? Date.parse(latestMsg.created_at) || 0 : 0;
      // Key on the latest message itself, not the unread count: the count
      // changes as messages are seen elsewhere and must not resurrect it.
      const id = `${scope}:messages:${latestMsg?.id ?? latest}`;
      const legacyId = `${legacyScope}:messages:${latest}:${g.unread}`;
      if (!known(dismissedIds, id, legacyId)) items.push({
        id,
        // Land on the thread the new message is actually in.
        href: `/p/${g.saved.token}/chat${latestEntry ? `?tab=${latestEntry.tab}` : ""}`,
        icon: "message",
        title,
        body: `${g.unread} new message${g.unread > 1 ? "s" : ""}`,
        at: latest || firstSeen(id),
        unread: !known(readIds, id, legacyId),
      });
    }
  }
  return items.sort((a, b) => b.at - a.at);
}
