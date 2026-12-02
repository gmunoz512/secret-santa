import { daysUntil } from "./format";
import type { MyView } from "./types";

export function upcomingLabel(date: string | null | undefined, today = new Date()): string | null {
  const days = daysUntil(date, today);
  if (days === null || days < 0) return null;
  return days === 0 ? "Exchange today" : days === 1 ? "Exchange tomorrow" : `${days} days to go`;
}

export function organizerProgress(view: MyView) {
  const people = view.participants.filter(p => p.takes_part);
  return { total: people.length, joined: people.filter(p => !p.pending).length, wishlists: people.filter(p => p.wish_count > 0).length };
}

export type GiftStage = "not-started" | "purchased" | "wrapped" | "ready";
export const GIFT_STAGES: { id: GiftStage; label: string }[] = [
  { id: "not-started", label: "Not started" }, { id: "purchased", label: "Purchased" },
  { id: "wrapped", label: "Wrapped" }, { id: "ready", label: "Ready to give" },
];
export function prepKey(view: MyView): string | null {
  return view.exchange.status === "drawn" && view.giftee && view.exchange.drawn_at
    ? `santaclo:gift-prep:${view.me.id}:${view.exchange.drawn_at}` : null;
}
