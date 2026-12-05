import type { MyView } from "./types";
/** A new draw invalidates the reveal; changing a recipient's name does not. */
export function matchRevealKey(token:string,view:Pick<MyView,"exchange"|"giftee">):string {
  if (!view.giftee || view.exchange.status!=="drawn") return "";
  return JSON.stringify([token,view.exchange.drawn_at??null,view.exchange.drawn_at?null:view.giftee.name]);
}
