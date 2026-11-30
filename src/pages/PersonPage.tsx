import { useCallback, useEffect, useState } from "react";
import { Shell } from "../components/Shell";
import { ShareLink } from "../components/ui";
import { api, ApiError } from "../lib/api";
import { countdownLabel, daysUntil, formatShortDate } from "../lib/format";
import { groupStatus } from "../lib/groups";
import { Icon } from "../components/Icon";
import { Link, navigate } from "../lib/router";
import { remember } from "../lib/saved";
import type { MyView } from "../lib/types";
import { NotFound } from "./NotFound";
import { MatchTab } from "./person/MatchTab";
import { MyWishlistTab } from "./person/MyWishlistTab";
import { GroupTab } from "./person/GroupTab";
import { OrganizeTab } from "./person/OrganizeTab";

type Tab = "match" | "wishlist" | "group" | "organize";
const POLL_MS = 10_000;

const TABS: Tab[] = ["match", "wishlist", "group", "organize"];
const asTab = (t: string | null): Tab | null => (TABS.includes(t as Tab) ? (t as Tab) : null);

export function PersonPage({ token, fresh, initialTab }: { token: string; fresh: string | null; initialTab: string | null }) {
  const [view, setView] = useState<MyView | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab | null>(asTab(initialTab));
  const [lastInitial, setLastInitial] = useState(initialTab);
  if (initialTab !== lastInitial) {
    setLastInitial(initialTab);
    if (asTab(initialTab)) setTab(asTab(initialTab));
  }
  const [welcome] = useState(fresh);

  const load = useCallback(async () => {
    try {
      const v = await api.view(token);
      if (!v) {
        setView(null);
        setError("This link doesn't match anyone. Check you copied the whole link, or ask the organizer if you were removed.");
        return;
      }
      setView(v);
      document.title = v.exchange.name;
    } catch (e) {
      if (e instanceof ApiError) setError(e.message);
    }
  }, [token]);

  useEffect(() => {
    // Defer the first load a tick so state is set from a callback, not the effect body.
    const first = setTimeout(load, 0);
    if (fresh || initialTab) navigate(`/p/${token}`, { replace: true });
    const id = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, POLL_MS);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => {
      clearTimeout(first);
      clearInterval(id);
      window.removeEventListener("focus", onFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, load]);

  useEffect(() => {
    if (view) remember({ token, name: view.exchange.name, me: view.me.name });
  }, [token, view]);

  if (error && !view) return <NotFound message={error} />;
  if (!view) return <Shell><p className="loading muted">Opening your page…</p></Shell>;

  const { exchange, me } = view;
  const drawn = exchange.status === "drawn";
  const defaultTab: Tab = drawn ? (me.takes_part ? "match" : "organize") : me.is_organizer ? "organize" : "wishlist";
  const active = tab ?? defaultTab;
  const tabs: { id: Tab; label: string }[] = [
    ...(me.takes_part ? [{ id: "match" as const, label: "Your match" }, { id: "wishlist" as const, label: "Wishlist" }] : []),
    { id: "group", label: "Group" },
    ...(me.is_organizer ? [{ id: "organize" as const, label: "Organize" }] : []),
  ];
  const date = formatShortDate(exchange.exchange_date);
  const status = groupStatus(view);
  const countdown = countdownLabel(daysUntil(exchange.exchange_date));
  const selfUrl = `${location.origin}/p/${token}`;

  return (
    <Shell>
      <Link href="/groups" className="back-link">
        <Icon name="chevronLeft" size={16} /> My groups
      </Link>
      <header className="exchange-head">
        <div className="group-card__head">
          <span className="group-card__icon"><Icon name="gift" size={24} /></span>
          <div className="group-card__titles">
            <p className="exchange-head__hi">Hi {me.name}</p>
            <h1 className="exchange-head__title">{exchange.name}</h1>
            <span className={`pill pill--${status.tone}`}>{status.label}</span>
          </div>
        </div>
        <dl className="stats">
          <div className="stat">
            <Icon name="calendar" className="stat__icon" />
            <dt>Exchange date</dt>
            <dd>
              {date ?? "Not set"}
              {countdown && <span className="stat__sub">{countdown}</span>}
            </dd>
          </div>
          <div className="stat">
            <Icon name="wallet" className="stat__icon" />
            <dt>Budget</dt>
            <dd>{exchange.budget ?? "Not set"}</dd>
          </div>
          <div className="stat">
            <Icon name="users" className="stat__icon" />
            <dt>Participants</dt>
            <dd>{view.participants.filter((p) => p.takes_part).length}</dd>
          </div>
          <div className="stat">
            <Icon name="clock" className="stat__icon" />
            <dt>Draw status</dt>
            <dd>{drawn ? "Names drawn" : "Not drawn yet"}</dd>
          </div>
        </dl>
      </header>

      {welcome && (
        <div className="welcome" role="status">
          <h2>{welcome === "organizer" ? "Your exchange is ready." : "You're in."}</h2>
          <p>
            This page is private to you. It's how you'll see who you drew, so keep the link somewhere safe. Anyone with
            it can see your page.
          </p>
          <ShareLink url={selfUrl} label="Your private link" />
        </div>
      )}

      <nav className="tabs" aria-label="Sections">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            className="tabs__tab"
            aria-current={active === t.id ? "page" : undefined}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <div className="tab-panel">
        {active === "match" && <MatchTab token={token} view={view} reload={load} />}
        {active === "wishlist" && <MyWishlistTab token={token} view={view} reload={load} />}
        {active === "group" && <GroupTab view={view} selfUrl={selfUrl} />}
        {active === "organize" && <OrganizeTab token={token} view={view} reload={load} />}
      </div>
    </Shell>
  );
}
