import { useState } from "react";
import { useAccount } from "../auth/account";
import { FamilyProfiles } from "../components/FamilyProfiles";
import { PersonalWishlist } from "../components/PersonalWishlist";
import { BackBar } from "../components/flow";
import { Icon } from "../components/Icon";
import { Shell } from "../components/Shell";
import { WishlistEditor } from "../components/Wishlist";
import { CarryOverPrompt } from "../components/CarryOverPrompt";
import { useGroups } from "../lib/groups";
import { Link } from "../lib/router";
import { wishlistTarget } from "../lib/wishTarget";

/** Screen 15: My Wishlist. Gift ideas live in the Gift Guide tab. */
export function Wishes({ startAdding = false }: { startAdding?: boolean }) {
  const { groups, reload } = useGroups();
  const { email } = useAccount();
  const offline = (groups ?? []).some((g) => g.state === "offline");
  const missing = (groups ?? []).some((g) => g.state === "gone");
  const mine = (groups ?? []).filter((g) => g.view && g.view.me.takes_part);
  const [hash] = useState<string | null>(() => (location.hash ? location.hash.slice(1) : null));
  // null until the person taps a list; "personal" or an exchange token after that.
  const [choice, setChoice] = useState<string | null>(null);
  const [adding, setAdding] = useState(startAdding);
  // Adds must land where the person's Santa can see them: an exchange list wins over the
  // private Personal list unless they explicitly picked Personal.
  const target = wishlistTarget(choice, hash, mine.map((g) => g.saved.token));
  const showingPersonal = target.personal;
  const current = target.personal ? undefined : mine.find((g) => g.saved.token === target.token);
  const loading = groups === null;
  const pick = (next: string) => { setChoice(next); setAdding(false); };

  return (
    <Shell chrome="back">
      <div className={`wishlist-page${showingPersonal ? " wishlist-page--personal" : ""}`}>
        <div className="wishlist-page__head">
          <BackBar href="/home" label="Home" />
          {!loading && (showingPersonal || current) && (
            <button type="button" className="round-btn round-btn--plain wishlist-page__add" aria-label="Add an item" onClick={() => setAdding(true)}>
              <Icon name="plus" size={24} />
            </button>
          )}
        </div>
        <header className="gg-head gg-head--festive wishlist-page__festive">
          <img className="gg-head__art wishlist-page__santa" src="/img/roster-santa-latino.svg" width={302} height={247} alt="" />
          <div className="gg-head__copy">
            <div className="festive-heading"><h1 className="gg-title">My Wishlist</h1><span className="festive-heading__rule" aria-hidden="true" /></div>
            <p className="muted gg-sub">Gifts your Santa can see, plus your private list.</p>
          </div>
        </header>

        <h2 className="subhead wishlist-page__list-name">My List</h2>

        {groups === null && <p className="muted loading">Loading your wishlists…</p>}
      {(offline || missing) && <div className="empty-card" role="status">
        <p className="muted">{offline ? "Some exchanges could not be loaded. Check your connection and try again." : "Some saved links no longer work."}</p>
        {offline && <button type="button" className="btn btn--outline btn--pill" onClick={() => void reload()}>Try again</button>}
        <Link href="/exchanges" className="see-all">Manage saved exchanges</Link>
      </div>}
        {!loading && <div className="pick-row" role="radiogroup" aria-label="Wishlist type">
          {mine.map(g => <button key={g.saved.token} type="button" role="radio" aria-checked={!showingPersonal && current === g} className="pick" onClick={() => pick(g.saved.token)}>{g.view!.exchange.name}</button>)}
          <button type="button" role="radio" aria-checked={showingPersonal} className="pick" onClick={() => pick("personal")}>{mine.length ? "Personal (private)" : "Personal"}</button>
        </div>}
        {!loading && showingPersonal && <><PersonalWishlist key={email ?? "guest"} adding={adding} setAdding={setAdding} onShowExchange={(token) => pick(token)} /><FamilyProfiles/></>}

        {current && !showingPersonal && (
          <div className="wishlist-page__body">
            <CarryOverPrompt token={current.saved.token} view={current.view!} reload={reload} />
            <p className="muted wishlist-page__note">Your Santa sees this list{current.view!.my_wishlist.length > 0 && <> · tap to edit</>}</p>
            <WishlistEditor key={current.saved.token} token={current.saved.token} items={current.view!.my_wishlist} onChange={reload} adding={adding} setAdding={setAdding} />
          </div>
        )}
      </div>
    </Shell>
  );
}
