import { useEffect, useState } from "react";
import { api } from "../lib/api";
import type { Person, WishItem } from "../lib/types";
import { Sheet } from "./flow";
import { Icon } from "./Icon";
import { ErrorNote } from "./ui";
import { WishList } from "./Wishlist";
import { InterestsBlock, hasInterests } from "./Interests";
import type { Interests } from "../lib/types";

/** Read-only sheet for a fellow participant's exchange wishlist. No purchase
 * marks here: those stay private to the assigned giver in View My Match. */
export function ParticipantWishlistSheet({ token, person, onClose }: { token: string; person: Person | null; onClose: () => void }) {
  const [loaded, setLoaded] = useState<{ id: string; items?: WishItem[]; interests?: Interests; error?: string } | null>(null);
  const personId = person?.id;
  useEffect(() => {
    if (!personId) return;
    let live = true;
    void api.participantWishlist(token, personId)
      .then((r) => { if (live) setLoaded({ id: personId, items: r.wishlist, interests: r }); })
      .catch((e) => { if (live) setLoaded({ id: personId, error: (e as Error).message }); });
    return () => { live = false; };
  }, [token, personId]);
  const items = loaded?.id === personId ? loaded?.items ?? null : null;
  const error = loaded?.id === personId ? loaded?.error ?? "" : "";
  const first = person?.name.split(" ")[0] ?? "";
  return (
    <Sheet open={person !== null} onClose={onClose} title={person ? `${first}'s wishlist` : "Wishlist"} className="sheet--wishlist">
      {error && <ErrorNote>{error}</ErrorNote>}
      {!error && items === null && <p className="muted loading">Loading…</p>}
      {items !== null && person && <InterestsBlock name={person.name} value={loaded?.interests ?? person} />}
      {items !== null && items.length === 0 && (
        <p className="muted">No items yet. {hasInterests(loaded?.interests ?? person) ? `No items, but ${first}'s interests above still give their Santa plenty to work with.` : `${first} hasn't added anything to this exchange.`}</p>
      )}
      {items !== null && items.length > 0 && (
        <>
          <p className="muted small">Everyone in this exchange can see this list.</p>
          <WishList items={items} />
        </>
      )}
    </Sheet>
  );
}

/** Count text in people rows, styled as a link, opens the sheet above. */
export function WishlistCountLink({ person, onOpen }: { person: Person; onOpen: (p: Person) => void }) {
  return (
    <button
      type="button"
      className="wishlist-count-link"
      onClick={() => onOpen(person)}
      aria-label={person.wish_count > 0 ? `View ${person.name}'s wishlist` : `View ${person.name}'s wishlist, no items yet`}
    >
      {person.wish_count > 0 ? `${person.wish_count} on wishlist` : "no wishlist yet 👹"}
    </button>
  );
}

/** Small pill button used in people rows to open the sheet above. */
export function ViewWishlistButton({ person, onOpen }: { person: Person; onOpen: (p: Person) => void }) {
  return (
    <button
      type="button"
      className="btn btn--outline btn--small people-list__wishlist-btn"
      onClick={() => onOpen(person)}
      aria-label={`View ${person.name}'s wishlist`}
    >
      <Icon name="heart" size={15} /> <span className="people-list__wishlist-label">Wishlist</span>
    </button>
  );
}
