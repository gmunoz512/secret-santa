const dateFmt = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "long", day: "numeric" });

/** "2026-12-20" as a local date (not UTC midnight), or null if it isn't one. */
function localDay(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const [y, m, d] = iso.split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d) : null;
}

/** "2026-12-20" -> "Sun, December 20". */
export function formatDate(iso: string | null | undefined): string | null {
  const day = localDay(iso);
  return day ? dateFmt.format(day) : null;
}

/** Whole days from `today` until the ISO date; negative once it has passed. */
export function daysUntil(iso: string | null | undefined, today = new Date()): number | null {
  const day = localDay(iso);
  if (!day) return null;
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((day.getTime() - start.getTime()) / 86_400_000);
}

/** A timestamp as "Nov 30, 3:08 PM", or "Mon, Nov 30, 3:08 PM" with `weekday`. */
export function dateTimeLabel(iso: string, { weekday = false } = {}): string {
  return new Date(iso).toLocaleString(undefined, {
    ...(weekday ? { weekday: "short" as const } : {}),
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function countdownLabel(days: number | null): string | null {
  if (days === null) return null;
  if (days > 1) return `${days} days to go`;
  if (days === 1) return "Tomorrow";
  if (days === 0) return "Today";
  return "Already happened";
}

export function timeLabel(iso: string, now = new Date()): string {
  const t = new Date(iso);
  const sameDay = t.toDateString() === now.toDateString();
  return sameDay
    ? t.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
    : t.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function safeHref(url: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

const shortFmt = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric" });

/** "2026-12-20" -> "Sun, Dec 20" */
export function formatShortDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return null;
  return shortFmt.format(new Date(y, m - 1, d));
}

const monthDayFmt = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

/** "2026-12-15" -> "Dec 15" */
export function formatMonthDay(iso: string | null | undefined): string | null {
  const day = localDay(iso);
  return day ? monthDayFmt.format(day) : null;
}
