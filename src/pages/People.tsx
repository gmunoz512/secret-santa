import { useState } from "react";
import { Initial } from "../components/flow";
import { Icon } from "../components/Icon";
import { Shell } from "../components/Shell";
import { useGroups } from "../lib/groups";
import { Link } from "../lib/router";
import { ParticipantWishlistSheet, ViewWishlistButton } from "../components/ParticipantWishlist";
import type { Person } from "../lib/types";

/** Show one private roster at a time, selected by its membership token. */
export function People() {
  const { groups, reload } = useGroups();
  const offline = (groups ?? []).some((g) => g.state === "offline");
  const missing = (groups ?? []).some((g) => g.state === "gone");
  const loaded = (groups ?? []).filter((g) => g.view);
  const [picked, setPicked] = useState<string | null>(null);
  const [viewing, setViewing] = useState<Person | null>(null);
  const current = picked ? loaded.find(g => g.saved.token === picked) : loaded.length === 1 ? loaded[0] : undefined;
  return (
    <Shell>
      <div className="page-head">
        <h1 className="section-head__title">People</h1>
        <p className="muted page-head__note">Choose an exchange to see its private participant list.</p>
      </div>
      {groups === null && <p className="muted loading">Loading…</p>}
      {groups !== null && loaded.length === 0 && !offline && !missing && (
        <div className="empty-card">
          <span className="group-card__icon"><Icon name="users" size={24} /></span>
          <div>
            <h3>Nobody here yet</h3>
            <p className="muted">People show up here once you create or join an exchange.</p>
          </div>
          <Link href="/new/occasion" className="btn btn--red btn--pill"><Icon name="plus" /> Create an exchange</Link>
        </div>
      )}
      {(offline || missing) && <div className="empty-card" role="status">
        <p className="muted">{offline ? "Some exchanges could not be loaded. Check your connection and try again." : "Some saved links no longer work."}</p>
        {offline && <button type="button" className="btn btn--outline btn--pill" onClick={() => void reload()}>Try again</button>}
        <Link href="/exchanges" className="see-all">Manage saved exchanges</Link>
      </div>}
      <div className="people-page">
        {loaded.length > 1 && <div className="panel"><h2 className="subhead">Choose an exchange</h2><div className="pick-row" role="radiogroup" aria-label="People exchange">{loaded.map(g => <button key={g.saved.token} className="pick" type="button" role="radio" aria-checked={g === current} onClick={() => setPicked(g.saved.token)}>{g.view!.exchange.name} · {g.view!.me.is_organizer ? "Organizer" : "Participant"}</button>)}</div></div>}
        {current ? [current].map(({ saved, view }) => {
          const v = view!;
          return (
            <section key={saved.token} className="panel">
              <div className="people-page__head">
                <h2 className="subhead">{v.exchange.name}</h2>
                <Link href={`/p/${saved.token}/${v.me.is_organizer ? "manage" : "people"}`} className="see-all">
                  {v.me.is_organizer && v.exchange.status === "open" ? "Manage" : "Open"} <Icon name="chevronRight" size={16} />
                </Link>
              </div>
              <ul className="people-list">
                {v.participants.map((p) => (
                  <li key={p.id} className="people-list__row">
                    <Initial name={p.name} photo={p.photo} tone={p.is_organizer ? "red" : "green"} />
                    <span className="people-list__name">
                      {p.name}{p.id === v.me.id && " (you)"}
                      <small>{[p.is_organizer && "Organizer", p.pending ? "hasn't opened their invite" : p.wish_count > 0 ? `${p.wish_count} on wishlist` : "no wishlist yet"].filter(Boolean).join(" · ")}</small>
                    </span>
                    <ViewWishlistButton person={p} onOpen={setViewing} />
                  </li>
                ))}
              </ul>
            </section>
          );
        }) : null}
      </div>
      {current && <ParticipantWishlistSheet token={current.saved.token} person={viewing} onClose={() => setViewing(null)} />}
    </Shell>
  );
}
