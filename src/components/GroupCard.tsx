import { themeImage, occasionLabel } from "../lib/catalog";
import { formatShortDate } from "../lib/format";
import { groupStatus, type Group } from "../lib/groups";
import { Link } from "../lib/router";
import { forget } from "../lib/saved";
import { Icon } from "./Icon";
import { Initial } from "./flow";
import { CONFIRMATION_ROSTERS, partitionParticipants, sortNoWishlistFirst } from "../lib/confirmationRosters";
import type { Person } from "../lib/types";
import { useState } from "react";
import { ParticipantWishlistSheet, WishlistCountLink } from "./ParticipantWishlist";

/** One exchange in a list: theme thumbnail, name, key facts, status, unread count. */
export function GroupCard({ group, showRoster = false }: { group: Group; showRoster?: boolean }) {
  const { saved, view } = group;
  const page = `/p/${saved.token}`;

  if (!view) {
    return (
      <article className="x-card x-card--muted">
        <span className="x-card__thumb x-card__thumb--empty"><Icon name="gift" size={22} /></span>
        <div className="x-card__body">
          <h3 className="x-card__title">{saved.name || "An exchange"}</h3>
          <p className="x-card__meta">
            {group.state === "gone"
              ? "This link no longer works. You may have been removed."
              : "Couldn't load this exchange. Check your connection."}
          </p>
        </div>
        {group.state === "offline" && <Link href={page} className="btn btn--small btn--outline">Try again</Link>}
        {group.state === "gone" && (
          <button type="button" className="btn btn--small btn--outline" onClick={() => { void forget(saved.token).catch(() => {}); }}>
            Remove
          </button>
        )}
      </article>
    );
  }

  const { exchange, me, participants } = view;
  const status = groupStatus(view);
  const inDraw = participants.filter((p) => p.takes_part).length;
  const facts = [
    occasionLabel(exchange.occasion),
    formatShortDate(exchange.exchange_date),
    exchange.budget,
  ].filter(Boolean);
  const people = `${inDraw} ${inDraw === 1 ? "person" : "people"}`;

  const card = (
    <Link href={page} className={`x-card${showRoster ? " x-card--roster-header" : ""}`}>
      <img className="x-card__thumb" src={themeImage(exchange.theme, "sm")} alt="" width={64} height={64} loading="lazy" />
      <div className="x-card__body">
        <h3 className="x-card__title">{exchange.name}</h3>
        <p className="x-card__meta">
          <span className="x-card__meta-row">{facts.join(" · ")}</span>
          <span className="x-card__meta-row">{people}</span>
        </p>
        <span className="x-card__tags">
          <span className={`pill pill--${status.tone}`}>{status.label}</span>
          {me.is_organizer && <span className="x-card__role">Organizer</span>}
        </span>
      </div>
      {group.unread > 0 && <span className="x-card__unread" aria-label={`${group.unread} new messages`}>{group.unread}</span>}
      {showRoster && <span className="exchange-roster__open">Open exchange</span>}
      <Icon name="chevronRight" size={20} className="x-card__chev" />
    </Link>
  );
  if (!showRoster) return card;
  return <article className="exchange-roster-card">
    {card}
    <ExchangeRoster participants={participants} previewLimit={3} href={page} exchangeName={exchange.name} />
  </article>;
}

export function ExchangeRoster({ participants, previewLimit, href, exchangeName, token, meId }: {
  participants: Person[];
  /** Full roster only: enables wishlist count links opening the gold sheet. */
  token?: string;
  meId?: string;
  /** List-card preview: show only this many names per panel, with a "+N more" row. */
  previewLimit?: number;
  href?: string;
  exchangeName?: string;
}) {
  const [viewing, setViewing] = useState<Person | null>(null);
  const members = partitionParticipants(participants);
  const preview = previewLimit !== undefined;
  const groups = CONFIRMATION_ROSTERS
    .map(group => ({ ...group, members: preview ? members[group.id] : sortNoWishlistFirst(members[group.id]) }))
    .filter(g => !preview || g.members.length > 0);
  const hidden = preview
    ? groups.reduce((sum, g) => sum + Math.max(0, g.members.length - previewLimit), 0)
    : 0;
  const roster = <div className="exchange-roster">
    {groups.map(g => {
      const shown = preview ? g.members.slice(0, previewLimit) : g.members;
      const more = g.members.length - shown.length;
      return <section key={g.id} className={`exchange-roster__panel exchange-roster__panel--${g.id}`} aria-label={g.title}>
        <div className="exchange-roster__head">
          <img src={`/img/${g.art}`} alt="" width={76} height={76} />
          <div className="exchange-roster__titles"><h4>{g.title}</h4><p>{g.description}</p></div>
          <span className="exchange-roster__count">{g.members.length} {g.label}</span>
        </div>
        {g.members.length ? <ul className="exchange-roster__rows">{shown.map(p => <li key={p.id} className="exchange-roster__row">
          <Initial name={p.name} photo={p.photo} tone={p.pending ? "red" : "green"} />
          <span className="exchange-roster__name">{p.name}{p.id === meId ? " (you)" : ""}</span>
          {token && !preview && <small className="exchange-roster__sub">{p.is_organizer && <span className="exchange-roster__org">Organizer · </span>}{p.pending ? "hasn't opened their invite" : p.takes_part ? <WishlistCountLink person={p} onOpen={setViewing} /> : "not drawing"}</small>}
          <span className="exchange-roster__status" aria-label={p.pending ? "Unconfirmed" : "Confirmed"}><Icon name={p.pending ? "clock" : "check"} size={18} /></span>
        </li>)}
        {more > 0 && <li className="exchange-roster__row exchange-roster__more">
          <span className="exchange-roster__more-count">+{more} more</span>
          <span className="exchange-roster__more-open">View exchange</span>
          <Icon name="chevronRight" size={18} />
        </li>}
        </ul> : <p className="muted exchange-roster__empty">{g.empty}</p>}
      </section>;
    })}
  </div>;
  if (!href) return <>{roster}{token && <ParticipantWishlistSheet token={token} person={viewing} onClose={() => setViewing(null)} />}</>;
  const label = hidden > 0
    ? `Open ${exchangeName ?? "exchange"}, ${hidden} more ${hidden === 1 ? "participant" : "participants"}`
    : `Open ${exchangeName ?? "exchange"}`;
  return <Link href={href} className="exchange-roster__link" aria-label={label}>{roster}</Link>;
}
