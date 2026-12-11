import type { Group } from "./groups";
import { isPast } from "./home";
import { deviceKey } from "./saved";

/** After "Not now" the prompt stays away for this long, then comes back if the list is still empty. */
export const PROMPT_RESHOW_MS = 3 * 24 * 60 * 60 * 1000;

export type WishlistPromptTarget = { token: string; name: string };

/** Where "Not now" is remembered: per exchange, on this device, keyed by a fingerprint and never the raw token. */
export function promptDismissKey(token: string): string {
  return "santaclo:wishlist-prompt-dismissed:" + deviceKey(token).split(":").pop();
}

export function readPromptDismissedAt(token: string): number {
  try { return Number(localStorage.getItem(promptDismissKey(token)) ?? "0") || 0; } catch { return 0; }
}

export function dismissPrompt(tokens: string[], now = Date.now()) {
  for (const t of tokens) {
    try { localStorage.setItem(promptDismissKey(t), String(now)); } catch { /* private mode: hidden for this visit only */ }
  }
}

/** One tap to the add sheet on that exchange's list (My Wishlist picks the exchange from the fragment). */
export function wishlistPromptHref(token: string): string {
  return `/wishes?add=1#${token}`;
}

/**
 * Exchanges where this person takes part, hasn't added a single wish, and hasn't just said "Not now".
 * Only the person's own list size is read: nobody else's wishlist is ever involved. Past exchanges,
 * exchanges that failed to load and people sitting out of the draw never qualify. A person with no
 * exchanges gets an empty list, so the prompt never shows.
 */
export function wishlistPromptTargets(
  groups: Group[],
  opts: { now?: number; today?: Date; dismissedAt?: (token: string) => number } = {},
): WishlistPromptTarget[] {
  const now = opts.now ?? Date.now();
  const today = opts.today ?? new Date(now);
  const dismissedAt = opts.dismissedAt ?? readPromptDismissedAt;
  const out: WishlistPromptTarget[] = [];
  for (const g of groups) {
    const v = g.view;
    if (g.state !== "ok" || !v || !v.me.takes_part || v.my_wishlist.length > 0 || isPast(v.exchange, today)) continue;
    const at = dismissedAt(g.saved.token);
    if (at && now - at < PROMPT_RESHOW_MS) continue;
    out.push({ token: g.saved.token, name: v.exchange.name });
  }
  return out;
}
