import { themeImage, occasionLabel } from "../lib/catalog";
import { formatShortDate } from "../lib/format";
import { groupStatus, type Group } from "../lib/groups";
import { Link } from "../lib/router";
import { forget } from "../lib/saved";
import { Icon } from "./Icon";

/** One exchange in a list: theme thumbnail, name, key facts, status, unread count. */
export function GroupCard({ group }: { group: Group }) {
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
    `${inDraw} ${inDraw === 1 ? "person" : "people"}`,
  ].filter(Boolean);

  return (
    <Link href={page} className="x-card">
      <img className="x-card__thumb" src={themeImage(exchange.theme, "sm")} alt="" width={64} height={64} loading="lazy" />
      <div className="x-card__body">
        <h3 className="x-card__title">{exchange.name}</h3>
        <p className="x-card__meta">{facts.join(" · ")}</p>
        <span className="x-card__tags">
          <span className={`pill pill--${status.tone}`}>{status.label}</span>
          {me.is_organizer && <span className="x-card__role">Organizer</span>}
        </span>
      </div>
      {group.unread > 0 && <span className="x-card__unread" aria-label={`${group.unread} new messages`}>{group.unread}</span>}
      <Icon name="chevronRight" size={20} className="x-card__chev" />
    </Link>
  );
}
