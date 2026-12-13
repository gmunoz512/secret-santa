import type { Invite, Person } from "./types";

/** The approved roster labels, artwork and empty states are shared by every presentation. */
export const CONFIRMATION_ROSTERS = [
  { id: "santa", title: "Santa’s List", description: "Confirmed participants", art: "roster-santa-latino.svg", tone: "ready", label: "confirmed", empty: "No one has confirmed yet." },
  { id: "naughty", title: "Naughty’s List", description: "Participants awaiting confirmation", art: "roster-coal-sack.svg", tone: "waiting", label: "unconfirmed", empty: "Everyone on the list has confirmed!" },
] as const;

/** Preserve server order; do not infer participation or confirmation from names or contact details. */
export function partitionParticipants<T extends Pick<Person, "takes_part" | "pending">>(people: readonly T[]) {
  const santa: T[] = [];
  const naughty: T[] = [];
  const sittingOut: T[] = [];
  for (const person of people) {
    if (!person.takes_part) sittingOut.push(person);
    else if (person.pending) naughty.push(person);
    else santa.push(person);
  }
  return { santa, naughty, sittingOut };
}

/** Empty wishlists first so they stand out, stable within each group. */
export function sortNoWishlistFirst<T extends Pick<Person, "wish_count">>(people: readonly T[]): T[] {
  return [...people.filter(p => p.wish_count === 0), ...people.filter(p => p.wish_count > 0)];
}

/** Public invitations already contain a server-filtered roster, not private participant records. */
export function partitionInviteRoster<T extends NonNullable<Invite["roster"]>[number]>(people: readonly T[]) {
  const santa: T[] = [];
  const naughty: T[] = [];
  for (const person of people) (person.confirmed ? santa : naughty).push(person);
  return { santa, naughty };
}
