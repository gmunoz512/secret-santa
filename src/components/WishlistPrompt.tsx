import { useState } from "react";
import { dismissPrompt, wishlistPromptHref, wishlistPromptTargets } from "../lib/wishlistPrompt";
import type { Group } from "../lib/groups";
import { Link } from "../lib/router";
import { Icon } from "./Icon";

/**
 * "Make a wishlist!" on the home dashboard for someone who is in an exchange but hasn't added a wish.
 * One button to the add sheet; "Not now" hides it on this device for a few days, per exchange.
 */
export function WishlistPrompt({ groups }: { groups: Group[] | null }) {
  const [now] = useState(() => Date.now());
  const [hidden, setHidden] = useState<string[]>([]);
  const targets = wishlistPromptTargets(groups ?? [], { now }).filter((t) => !hidden.includes(t.token));
  if (!targets.length) return null;
  const first = targets[0];
  const more = targets.length - 1;
  return (
    <section className="wish-prompt" aria-labelledby="wish-prompt-title">
      <span className="wish-prompt__icon" aria-hidden="true"><Icon name="gift" size={28} /></span>
      <div className="wish-prompt__text">
        <h2 id="wish-prompt-title">Make a wishlist!</h2>
        <p>
          Add a few gift ideas for <strong>{first.name}</strong>{more > 0 ? ` and ${more} more ${more === 1 ? "exchange" : "exchanges"}` : ""} so your Secret Santa knows what you'd love.
        </p>
      </div>
      <Link href={wishlistPromptHref(first.token)} className="btn btn--red btn--pill wish-prompt__go"><Icon name="plus" size={18} /> Make my wishlist</Link>
      <button type="button" className="link-button wish-prompt__later" onClick={() => { dismissPrompt(targets.map((t) => t.token)); setHidden((h) => [...h, ...targets.map((t) => t.token)]); }}>Not now</button>
    </section>
  );
}
