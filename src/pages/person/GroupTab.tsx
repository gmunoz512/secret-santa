import { ShareLink } from "../../components/ui";
import type { MyView } from "../../lib/types";

export function GroupTab({ view, selfUrl }: { view: MyView; selfUrl: string }) {
  const { exchange, participants, me } = view;
  const inDraw = participants.filter((p) => p.takes_part);
  return (
    <div className="group">
      {exchange.message && (
        <section className="block">
          <h2 className="section-title">From {exchange.organizer_name ?? "the organizer"}</h2>
          <blockquote className="note">{exchange.message}</blockquote>
        </section>
      )}
      <section className="block">
        <h2 className="section-title">
          {inDraw.length} {inDraw.length === 1 ? "person" : "people"} in the draw
        </h2>
        <ul className="people">
          {participants.map((p) => (
            <li key={p.id} className="person">
              <span className="person__name">
                {p.name}
                {p.id === me.id && <span className="person__you"> (you)</span>}
              </span>
              <span className="person__meta">
                {p.is_organizer && "Organizer"}
                {p.is_organizer && !p.takes_part && ", not drawing"}
                {p.takes_part && !p.is_organizer && (p.wish_count > 0 ? `${p.wish_count} on wishlist` : "No wishlist yet")}
                {p.takes_part && p.is_organizer && (p.wish_count > 0 ? `, ${p.wish_count} on wishlist` : ", no wishlist yet")}
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className="block">
        <h2 className="section-title">Get back to this page</h2>
        <p className="block__intro">There's no password. This link is your way in, so don't share it.</p>
        <ShareLink url={selfUrl} label="Your private link" />
      </section>
    </div>
  );
}
