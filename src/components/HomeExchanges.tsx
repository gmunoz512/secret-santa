import { upcomingLabel } from "../lib/engagement";
import { formatMonthDay } from "../lib/format";
import type { Group } from "../lib/groups";
import { homeExchangeStatus } from "../lib/home";
import { Link } from "../lib/router";
import { Icon } from "./Icon";

/** The home screen's compact exchange rows: gift tile, name, date, status. Falls back to "See all" for the rest. */
export function HomeExchanges({ groups, limit = 3 }: { groups: Group[]; limit?: number }) {
  const rows = groups.slice(0, limit);
  return (
    <ul className="hx-list">
      {rows.map((g) => {
        const name = g.view?.exchange.name ?? g.saved.name ?? "An exchange";
        const date = formatMonthDay(g.view?.exchange.exchange_date);
        const countdown = upcomingLabel(g.view?.exchange.exchange_date);
        const status = g.view ? homeExchangeStatus(g.view.exchange) : null;
        return (
          <li key={g.saved.token}>
            <Link href={`/p/${g.saved.token}`} className="hx-row">
              <span className="hx-row__tile"><Icon name="gift" size={25} /></span>
              <span className="hx-row__body">
                <span className="hx-row__name">{name}</span>
                <span className="hx-row__meta">
                  {g.view ? (
                    date ? <><Icon name="calendar" size={15} />{date}</> : "Date not set"
                  ) : g.state === "gone" ? "This link no longer works" : "Couldn't load. Check your connection"}
                </span>
                {countdown && <span className="hx-countdown">{countdown}</span>}
              </span>
              {g.unread > 0 && <span className="x-card__unread" aria-label={`${g.unread} new messages`}>{g.unread}</span>}
              {status && <span className={`hx-pill hx-pill--${status.tone}`}>{status.label}</span>}
              <Icon name="chevronRight" size={18} className="hx-row__chev" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
