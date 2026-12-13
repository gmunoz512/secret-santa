import { wishSignature } from "./personal";
import { deviceKey } from "./saved";
import type { WishItem } from "./types";

/**
 * Which list the My Wishlist page opens on. Anything added there must land where the
 * person's Secret Santa (and the People page) can see it, so an exchange list always wins
 * over the private Personal list unless the person explicitly picked Personal.
 *
 * - `choice`: "personal" or an exchange token the person tapped; null when they haven't chosen.
 * - `hash`: a token from the URL (#token), e.g. from an exchange page link, or "personal"
 *   for links that mean the private list (family profiles in Settings).
 * - `tokens`: exchanges this device takes part in, in display order.
 */
export function wishlistTarget(choice: string | null, hash: string | null, tokens: string[]): { personal: true } | { personal: false; token: string } {
  if (choice === "personal" || (!choice && hash === "personal")) return { personal: true };
  for (const t of [choice, hash]) if (t && tokens.includes(t)) return { personal: false, token: t };
  return tokens.length ? { personal: false, token: tokens[0] } : { personal: true };
}

/**
 * Destination for a new item added from the Personal list. In an exchange, it defaults
 * to the exchange list Santa sees (the Capo case: guest adds to Personal, Santa sees
 * nothing); Personal-only must be chosen explicitly. No exchange means Personal.
 */
export function defaultWishDestination(hasExchange: boolean): "exchange" | "personal" {
  return hasExchange ? "exchange" : "personal";
}

/** Private Personal items that aren't on the given exchange list yet, i.e. that Santa can't see. */
export function unsharedItems(personal: WishItem[], exchangeList: WishItem[]): WishItem[] {
  const shared = new Set(exchangeList.map(wishSignature));
  return personal.filter((w) => !shared.has(wishSignature(w)));
}

/**
 * Gift Guide "Add to which wishlist?" rows: exchange lists first (Santa sees them),
 * the private Personal list last.
 */
export function pickerOrder<T>(exchanges: T[]): Array<{ kind: "exchange"; group: T } | { kind: "personal" }> {
  return [...exchanges.map((group) => ({ kind: "exchange" as const, group })), { kind: "personal" as const }];
}

/** Where "Not now" on the carry-over prompt is remembered: per exchange, no raw token. */
export function carryDismissKey(token: string): string {
  return "santaclo:carry-dismissed:" + deviceKey(token).split(":").pop();
}
