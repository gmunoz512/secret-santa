import { useState } from "react";
import { useAccount } from "../auth/account";
import { FamilyProfiles } from "../components/FamilyProfiles";
import { PersonalWishlist } from "../components/PersonalWishlist";
import { BackBar } from "../components/flow";
import { Disclosure, DisclosureSheet, ProductCard } from "../components/gifts";
import { GUIDES, PRODUCTS, tierForBudget, tierOf } from "../lib/gifts/catalog";
import { Icon } from "../components/Icon";
import { Shell } from "../components/Shell";
import { GiftPurchaseList } from "../components/GiftPurchaseList";
import { WishlistEditor } from "../components/Wishlist";
import { CarryOverPrompt } from "../components/CarryOverPrompt";
import { useGroups } from "../lib/groups";
import { Link } from "../lib/router";
import { isRevealed } from "../lib/saved";
import type { MyView } from "../lib/types";
import { wishlistTarget } from "../lib/wishTarget";

/** Screen 15: My Wishlist, with Gift Ideas for the person you're buying for. */
export function Wishes({ initialTab, startAdding = false }: { initialTab: string | null; startAdding?: boolean }) {
  const { groups, reload } = useGroups();
  const { email } = useAccount();
  const offline = (groups ?? []).some((g) => g.state === "offline");
  const missing = (groups ?? []).some((g) => g.state === "gone");
  const mine = (groups ?? []).filter((g) => g.view && g.view.me.takes_part);
  const [tab, setTab] = useState<"list" | "ideas">(initialTab === "ideas" ? "ideas" : "list");
  const [hash] = useState<string | null>(() => (location.hash ? location.hash.slice(1) : null));
  // null until the person taps a list; "personal" or an exchange token after that.
  const [choice, setChoice] = useState<string | null>(null);
  const [adding, setAdding] = useState(startAdding);
  // Adds must land where the person's Santa can see them: an exchange list wins over the
  // private Personal list unless they explicitly picked Personal.
  const target = wishlistTarget(choice, hash, mine.map((g) => g.saved.token));
  const showingPersonal = target.personal;
  const current = target.personal ? undefined : mine.find((g) => g.saved.token === target.token);
  // Gift Ideas always follow an exchange, even while the Personal list is showing.
  const ideasTarget = wishlistTarget(choice === "personal" ? null : choice, hash, mine.map((g) => g.saved.token));
  const ideasCurrent = ideasTarget.personal ? undefined : mine.find((g) => g.saved.token === ideasTarget.token);
  const loading = groups === null;
  const pick = (next: string) => { setChoice(next); setAdding(false); };

  return (
    <Shell chrome="back">
      <div className={`wishlist-page${tab === "list" && showingPersonal ? " wishlist-page--personal" : ""}`}>
        <div className="wishlist-page__head">
          <BackBar href="/home" label="Home" />
          <h1 className="flow-title">My Wishlist</h1>
          {tab === "list" && !loading && (showingPersonal || current) && (
            <button type="button" className="round-btn round-btn--plain wishlist-page__add" aria-label="Add an item" onClick={() => setAdding(true)}>
              <Icon name="plus" size={24} />
            </button>
          )}
        </div>

        <div className="seg seg--red" role="tablist" aria-label="Wishlist">
          <button type="button" role="tab" aria-selected={tab === "list"} className="seg__tab" onClick={() => setTab("list")}>My List</button>
          <button type="button" role="tab" aria-selected={tab === "ideas"} className="seg__tab" onClick={() => setTab("ideas")}>Gift Ideas</button>
        </div>

        {groups === null && <p className="muted loading">Loading your wishlists…</p>}
      {(offline || missing) && <div className="empty-card" role="status">
        <p className="muted">{offline ? "Some exchanges could not be loaded. Check your connection and try again." : "Some saved links no longer work."}</p>
        {offline && <button type="button" className="btn btn--outline btn--pill" onClick={() => void reload()}>Try again</button>}
        <Link href="/exchanges" className="see-all">Manage saved exchanges</Link>
      </div>}
        {tab === "list" && !loading && <div className="pick-row" role="radiogroup" aria-label="Wishlist type">
          {mine.map(g => <button key={g.saved.token} type="button" role="radio" aria-checked={!showingPersonal && current === g} className="pick" onClick={() => pick(g.saved.token)}>{g.view!.exchange.name}</button>)}
          <button type="button" role="radio" aria-checked={showingPersonal} className="pick" onClick={() => pick("personal")}>{mine.length ? "Personal (private)" : "Personal"}</button>
        </div>}
        {tab === "list" && !loading && showingPersonal && <><PersonalWishlist key={email ?? "guest"} adding={adding} setAdding={setAdding} onShowExchange={(token) => pick(token)} /><FamilyProfiles/></>}
        {tab === "ideas" && mine.length > 1 && (
          <div className="pick-row" role="radiogroup" aria-label="Exchange">
            {mine.map((g) => (
              <button key={g.saved.token} type="button" role="radio" aria-checked={ideasCurrent === g} className="pick" onClick={() => setChoice(g.saved.token)}>
                {g.view!.exchange.name}
              </button>
            ))}
          </div>
        )}

        {current && tab === "list" && !showingPersonal && (
          <div className="wishlist-page__body">
            <CarryOverPrompt token={current.saved.token} view={current.view!} reload={reload} />
            <p className="muted wishlist-page__note">Your Secret Santa in <strong>{current.view!.exchange.name}</strong> sees this list. Tap an item to edit it.</p>
            <WishlistEditor key={current.saved.token} token={current.saved.token} items={current.view!.my_wishlist} onChange={reload} adding={adding} setAdding={setAdding} />
          </div>
        )}

        {tab === "ideas" && (
          <div className="wishlist-page__body ideas-tab">
            {ideasCurrent && <GifteeIdeas key={ideasCurrent.saved.token} token={ideasCurrent.saved.token} view={ideasCurrent.view!} />}
            <GuidePicks budget={ideasCurrent?.view?.exchange.budget ?? null} />
          </div>
        )}
      </div>
    </Shell>
  );
}

function GifteeIdeas({ token, view }: { token: string; view: MyView }) {
  const { giftee } = view;
  if (!giftee) return <p className="panel muted">Once names are drawn, your giftee's wishlist shows up here first.</p>;
  if (!isRevealed(token)) {
    return (
      <p className="panel muted">
        <Link href={`/p/${token}/match`}>Turn over your gift tag</Link> to see who you drew and what they'd like.
      </p>
    );
  }
  const first = giftee.name.split(" ")[0];
  return (
    <section className="panel">
      <h2 className="subhead">{first}'s wishlist</h2>
      {giftee.wishlist.length ? <GiftPurchaseList token={token} drawnAt={view.exchange.drawn_at} items={giftee.wishlist} /> : <p className="muted">{first} hasn't added anything yet. <Link href={`/p/${token}/chat`}>Ask them a question</Link>.</p>}
    </section>
  );
}

/** A few Gift Guide picks that fit the exchange's budget, with a way into the full guide. */
function GuidePicks({ budget }: { budget: string | null }) {
  const [about, setAbout] = useState(false);
  const tier = tierForBudget(budget);
  const guide = GUIDES.find((g) => g.id === tier);
  const picks = PRODUCTS.filter((p) => (tier ? tierOf(p.price) === tier : p.categories.includes("trending"))).slice(0, 4);
  const href = tier ? `/gifts?budget=${tier}` : "/gifts";
  return (
    <section className="gg-picks">
      <div className="gg-results__head">
        <h2 className="subhead">{guide ? `Gift Guide: ${guide.label}` : "Trending in the Gift Guide"}</h2>
        <Link href={href} className="gg-clear">See all</Link>
      </div>
      <Disclosure onReadMore={() => setAbout(true)} />
      <ul className="gg-grid gg-grid--picks">
        {picks.map((p) => <ProductCard key={p.asin} product={p} />)}
      </ul>
      <Link href={href} className="btn btn--outline btn--pill btn--block"><Icon name="bag" size={18} /> Browse the Gift Guide</Link>
      <DisclosureSheet open={about} onClose={() => setAbout(false)} />
    </section>
  );
}
