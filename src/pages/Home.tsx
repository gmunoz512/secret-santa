import { useState } from "react";
import { GiftTag } from "../components/GiftTag";
import { Shell } from "../components/Shell";
import { Link } from "../lib/router";
import { forget, listSaved } from "../lib/saved";

export function Home() {
  const [saved, setSaved] = useState(listSaved);

  return (
    <Shell wide>
      <section className="hero">
        <div className="hero__copy">
          <h1 className="display">Secret Santa, sorted.</h1>
          <p className="lede">
            Set a budget, send one link, and draw names. Everyone gets a private page with who they're buying for,
            that person's wishlist, and a way to ask them questions without giving themselves away.
          </p>
          <div className="hero__actions">
            <Link href="/new" className="btn btn--primary btn--large">
              Start an exchange
            </Link>
            <span className="hero__aside">Free. No accounts or passwords.</span>
          </div>
        </div>
        <div className="hero__tag">
          <GiftTag to="Whoever you draw" from="From your Secret Santa" />
        </div>
      </section>

      {saved.length > 0 && (
        <section className="saved" aria-labelledby="saved-title">
          <h2 id="saved-title" className="section-title">
            Your exchanges on this device
          </h2>
          <ul className="saved__list">
            {saved.map((s) => (
              <li key={s.token} className="saved__item">
                <Link href={`/p/${s.token}`} className="saved__link">
                  <span className="saved__name">{s.name}</span>
                  <span className="saved__me">as {s.me}</span>
                </Link>
                <button
                  type="button"
                  className="btn btn--small btn--quiet"
                  onClick={() => {
                    forget(s.token);
                    setSaved(listSaved());
                  }}
                  aria-label={`Remove ${s.name} from this device`}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="steps" aria-labelledby="steps-title">
        <h2 id="steps-title" className="section-title">
          How it works
        </h2>
        <ol className="steps__list">
          <li>
            <h3>Set it up</h3>
            <p>Name the exchange, pick a budget and the day you'll swap gifts.</p>
          </li>
          <li>
            <h3>Send the invite link</h3>
            <p>Friends join with just their name. Keep couples from drawing each other.</p>
          </li>
          <li>
            <h3>Draw names</h3>
            <p>Each person sees only their own match, plus that person's wishlist.</p>
          </li>
        </ol>
      </section>
    </Shell>
  );
}
