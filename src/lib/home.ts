import type { Group } from "./groups";
import type { MyView } from "./types";

type Exchange = MyView["exchange"];
function localDay(today: Date) {
  return [today.getFullYear(), String(today.getMonth() + 1).padStart(2, "0"), String(today.getDate()).padStart(2, "0")].join("-");
}
export function isPast(e: Exchange, today: Date) {
  return !!e.exchange_date && e.exchange_date < localDay(today);
}
export function homeExchangeStatus(e: Exchange, today = new Date()): { label: string; tone: "active" | "drawn" | "past" | "waiting" } {
  if (isPast(e, today)) return e.status === "drawn" ? { label: "Past exchange", tone: "past" } : { label: "Past date", tone: "waiting" };
  if (e.status === "drawn") return { label: "Drawn", tone: "drawn" };
  if (e.draw_at) return { label: "Scheduled", tone: "active" };
  return { label: "Active", tone: "active" };
}

/** Upcoming exchanges first; unread messages and nearest dates within that group. */
export function prioritizeHomeExchanges(groups: Group[], today = new Date()): Group[] {
  const rank = (g: Group) => !g.view ? 2 : !isPast(g.view.exchange, today) ? 0 : g.view.exchange.status === "open" ? 1 : 3;
  return [...groups].sort((a, b) => {
    const bucket = rank(a) - rank(b);
    if (bucket) return bucket;
    if (rank(a) === 0) {
      const unread = Number(b.unread > 0) - Number(a.unread > 0);
      if (unread) return unread;
      const date = (a.view?.exchange.exchange_date ?? "9999").localeCompare(b.view?.exchange.exchange_date ?? "9999");
      if (date) return date;
    }
    return b.saved.savedAt - a.saved.savedAt;
  });
}

/** Never use a different guest's device-local name to greet a signed-in account. */
export function accountGreetingName(groups: Group[], email: string | null): string {
  if (!email) return "";
  const key = email.trim().toLowerCase();
  for (const g of groups) {
    const me = g.view?.me;
    if (me && [me.email, me.contact_kind === "email" ? me.contact : null].some((v) => v?.trim().toLowerCase() === key)) {
      return me.name.trim().split(/\s+/)[0] ?? "";
    }
  }
  return "";
}
