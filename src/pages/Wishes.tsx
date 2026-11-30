import { useEffect } from "react";
import { Icon } from "../components/Icon";
import { Shell } from "../components/Shell";
import { WishList, WishlistEditor } from "../components/Wishlist";
import { useGroups } from "../lib/groups";
import { Link } from "../lib/router";
import { isRevealed } from "../lib/saved";

export function Wishes() {
  const { groups, reload } = useGroups();
  const mine = (groups ?? []).filter((g) => g.view && g.view.me.takes_part);

  useEffect(() => {
    if (!groups || !location.hash) return;
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "start" });
  }, [groups]);

  return (
    <Shell>
      <div className="page-head">
        <h1 className="section-head__title">Wishes</h1>
        <p className="muted page-head__note">Your wishlist for each group, and the list of the person you're buying for. Only your Secret Santa sees your list.</p>
      </div>

      {groups === null && <p className="muted loading">Loading your wishlists…</p>}
      {groups !== null && mine.length === 0 && (
        <div className="empty-card">
          <span className="group-card__icon"><Icon name="heart" size={24} /></span>
          <div>
            <h3>No wishlists yet</h3>
            <p className="muted">Join or create a group and you'll get a wishlist for it here.</p>
          </div>
          <Link href="/new" className="btn btn--red"><Icon name="plus" /> Create group</Link>
        </div>
      )}

      <div className="wishes-page">
        {mine.map(({ saved, view }) => {
          const v = view!;
          const revealed = isRevealed(saved.token);
          const first = v.giftee?.name.split(" ")[0];
          return (
            <section key={saved.token} id={saved.token} className="panel wish-group" aria-labelledby={`wg-${saved.token}`}>
              <div className="wish-group__head">
                <span className="group-card__icon"><Icon name="gift" size={22} /></span>
                <h2 id={`wg-${saved.token}`} className="wish-group__title">
                  <Link href={`/p/${saved.token}`}>{v.exchange.name}</Link>
                </h2>
              </div>
              <div className="wish-group__cols">
                <div>
                  <h3 className="subhead">Your wishlist</h3>
                  <WishlistEditor token={saved.token} items={v.my_wishlist} onChange={reload} />
                </div>
                <div>
                  <h3 className="subhead">{v.giftee && revealed ? `${first}'s wishlist` : "Your match's wishlist"}</h3>
                  {!v.giftee ? (
                    <p className="muted">You'll see it here once names are drawn.</p>
                  ) : !revealed ? (
                    <p className="muted">
                      <Link href={`/p/${saved.token}?tab=match`}>Turn over your gift tag</Link> to see who you drew and what they'd like.
                    </p>
                  ) : v.giftee.wishlist.length ? (
                    <WishList items={v.giftee.wishlist} />
                  ) : (
                    <p className="muted">{first} hasn't added anything yet. <Link href={`/p/${saved.token}?tab=match`}>Ask them a question</Link>.</p>
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </Shell>
  );
}
