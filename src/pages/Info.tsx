import { Shell } from "../components/Shell";
import { Link } from "../lib/router";

/** Honest product facts only. Operator and contact details are not published here. */
export function About() {
  return (
    <Shell>
      <article className="privacy-page">
        <div className="page-head">
          <h1 className="section-head__title">About Santaclo</h1>
          <p className="muted">A free, guest-first Secret Santa organizer with a curated gift guide.</p>
        </div>
        <section className="panel">
          <h2 className="subhead">How it works</h2>
          <p>Create an exchange, invite your group with a link, and everyone joins without needing an account. Once names are drawn, each person gets a private link to see their match, their match's wishlist, and anonymous messages.</p>
          <p>Everyone in an exchange can view everyone else's exchange wishlist. Personal wishlists stay private until you choose to share items into an exchange.</p>
        </section>
        <section className="panel">
          <h2 className="subhead">Gift Guide</h2>
          <p>The Gift Guide collects hand-picked gift ideas by price, category and brand. Product links open third-party stores. As an Amazon Associate I earn from qualifying purchases.</p>
          <Link href="/gifts" className="btn btn--green btn--pill">Browse the Gift Guide</Link>
        </section>
        <section className="panel">
          <h2 className="subhead">Your data</h2>
          <p>Accounts are optional. Read how exchange details, wishlists and private links are handled on the privacy page.</p>
          <Link href="/privacy" className="btn btn--outline btn--pill">Privacy &amp; data use</Link>
        </section>
      </article>
    </Shell>
  );
}

export function Help() {
  return (
    <Shell>
      <article className="privacy-page">
        <div className="page-head">
          <h1 className="section-head__title">Help</h1>
          <p className="muted">Quick answers for the things people ask most.</p>
        </div>
        <section className="panel">
          <h2 className="subhead">I lost my private link</h2>
          <p>Use the recovery form in Settings with the email or mobile number on your exchange. A new private link is sent to that contact.</p>
          <Link href="/settings" className="btn btn--green btn--pill">Open Settings</Link>
        </section>
        <section className="panel">
          <h2 className="subhead">My Santa cannot see my wishlist</h2>
          <p>Items on your Personal (private) list are only visible to you. Add items to your exchange list, or tap Share on your personal list, so your Santa can see them.</p>
          <Link href="/wishes" className="btn btn--outline btn--pill">Open My Wishlist</Link>
        </section>
        <section className="panel">
          <h2 className="subhead">Do I need an account?</h2>
          <p>No. You can create and join exchanges as a guest with your private link. An optional account keeps your exchanges and personal wishlist available on other devices.</p>
        </section>
        <section className="panel">
          <h2 className="subhead">Who can see what?</h2>
          <p>Members can see the names and exchange wishlists of people in their exchange. Who drew whom stays hidden, purchase marks are private to the giver, and personal wishlists stay private until shared.</p>
          <Link href="/privacy" className="btn btn--outline btn--pill">Privacy &amp; data use</Link>
        </section>
      </article>
    </Shell>
  );
}
