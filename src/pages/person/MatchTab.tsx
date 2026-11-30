import { useEffect, useState } from "react";
import { GiftTag } from "../../components/GiftTag";
import { Thread } from "../../components/Thread";
import { WishList } from "../../components/Wishlist";
import type { MyView } from "../../lib/types";
import { incomingCount } from "../../lib/groups";
import { isRevealed, markRevealed, setSeen } from "../../lib/saved";

type Props = { token: string; view: MyView; reload: () => Promise<void> };


export function MatchTab({ token, view, reload }: Props) {
  const { giftee, santa, exchange } = view;
  const [revealed, setRevealed] = useState(() => isRevealed(token));

  // Reading this tab counts as seeing your messages (clears the bell dot).
  useEffect(() => {
    if (revealed || !giftee) setSeen(token, incomingCount(view));
  }, [token, view, revealed, giftee]);

  if (!giftee) {
    return (
      <section className="match">
        <div className="match__tag">
          <GiftTag to="Not drawn yet" from={`${exchange.organizer_name ?? "The organizer"} draws names once everyone's in`} size="md" />
        </div>
        <p className="muted match__hint">While you wait, add a few things to your wishlist.</p>
      </section>
    );
  }

  const open = () => {
    markRevealed(token);
    setRevealed(true);
  };
  const first = giftee.name.split(" ")[0];

  return (
    <section className="match">
      <div className="match__tag">
        <GiftTag to={giftee.name} from="From you, secretly" sealed={!revealed} onOpen={open} sealLabel="Tap to see who you drew" />
      </div>

      {revealed && (
        <div className="match__grid">
          <section className="block" aria-labelledby="their-list">
            <h2 id="their-list" className="section-title">
              {first}'s wishlist
            </h2>
            {giftee.wishlist.length > 0 ? (
              <WishList items={giftee.wishlist} />
            ) : (
              <p className="muted">{first} hasn't added anything yet. Ask them below.</p>
            )}
          </section>

          <section className="block" aria-labelledby="ask">
            <h2 id="ask" className="section-title">
              Ask {first} something
            </h2>
            <p className="block__intro">They'll see it from "Your Secret Santa", never your name.</p>
            <Thread
              token={token}
              to="giftee"
              messages={giftee.thread}
              theirLabel={first}
              placeholder={`Shoe size? Favourite colour? Allergies?`}
              onSent={reload}
            />
          </section>

          {santa && (
            <section className="block" aria-labelledby="santa">
              <h2 id="santa" className="section-title">
                Your Secret Santa
              </h2>
              <p className="block__intro">Someone drew you. Answer their questions here; you won't see who they are.</p>
              <Thread
                token={token}
                to="santa"
                messages={santa.thread}
                theirLabel="Secret Santa"
                placeholder="Leave a hint for your Secret Santa"
                onSent={reload}
              />
            </section>
          )}
        </div>
      )}
    </section>
  );
}
