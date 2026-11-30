import { formatMonthDay } from "../lib/format";
import { useGroups, type Group } from "../lib/groups";
import { Link } from "../lib/router";
import { Icon } from "./Icon";

/** "Active" until names are drawn, then "Drawn"; past exchanges read "Done". */
function homeStatus(g: Group, today = new Date()): { label: string; tone: "active" | "drawn" | "done" } {
  const x = g.view!.exchange;
  const day = x.exchange_date ? new Date(`${x.exchange_date}T23:59:59`) : null;
  if (day && day < today) return { label: "Done", tone: "done" };
  return x.status === "drawn" ? { label: "Drawn", tone: "drawn" } : { label: "Active", tone: "active" };
}

/** The home screen's compact exchange rows: gift tile, name, date, status. Falls back to "See all" for the rest. */
export function HomeExchanges({ limit = 3 }: { limit?: number }) {
  const { groups } = useGroups();
  const rows = (groups ?? []).slice(0, limit);
  return (
    <ul className="hx-list">
      {rows.map((g) => {
        const name = g.view?.exchange.name ?? g.saved.name ?? "An exchange";
        const date = formatMonthDay(g.view?.exchange.exchange_date);
        const status = g.view ? homeStatus(g) : null;
        return (
          <li key={g.saved.token}>
            <Link href={`/p/${g.saved.token}`} className="hx-row">
              <span className="hx-row__tile"><Icon name="gift" size={24} /></span>
              <span className="hx-row__body">
                <span className="hx-row__name">{name}</span>
                <span className="hx-row__meta">
                  {g.view ? (
                    date && <><Icon name="calendar" size={15} />{date}</>
                  ) : g.state === "gone" ? "This link no longer works" : "Couldn't load. Check your connection"}
                </span>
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
