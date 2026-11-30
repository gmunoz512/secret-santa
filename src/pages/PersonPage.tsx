import { useCallback, useEffect, useState } from "react";
import { Shell } from "../components/Shell";
import { ShareLink } from "../components/ui";
import { api, ApiError } from "../lib/api";
import { countdownLabel, daysUntil, formatDate } from "../lib/format";
import { navigate } from "../lib/router";
import { remember } from "../lib/saved";
import type { MyView } from "../lib/types";
import { NotFound } from "./NotFound";
import { MatchTab } from "./person/MatchTab";
import { MyWishlistTab } from "./person/MyWishlistTab";
import { GroupTab } from "./person/GroupTab";
import { OrganizeTab } from "./person/OrganizeTab";

type Tab = "match" | "wishlist" | "group" | "organize";
const POLL_MS = 10_000;

export function PersonPage({ token, fresh }: { token: string; fresh: string | null }) {
  const [view, setView] = useState<MyView | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab | null>(null);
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
    if (fresh) navigate(`/p/${token}`, { replace: true });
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
  if (!view) return <Shell><p className="loading">Opening your page…</p></Shell>;

  const { exchange, me } = view;
  const drawn = exchange.status === "drawn";
  const defaultTab: Tab = drawn ? (me.takes_part ? "match" : "organize") : me.is_organizer ? "organize" : "wishlist";
  const active = tab ?? defaultTab;
  const tabs: { id: Tab; label: string }[] = [
    ...(me.takes_part ? [{ id: "match" as const, label: "Your match" }, { id: "wishlist" as const, label: "Wishlist" }] : []),
    { id: "group", label: "Group" },
    ...(me.is_organizer ? [{ id: "organize" as const, label: "Organize" }] : []),
  ];
  const date = formatDate(exchange.exchange_date);
  const countdown = countdownLabel(daysUntil(exchange.exchange_date));
  const selfUrl = `${location.origin}/p/${token}`;

  return (
    <Shell wide>
      <header className="exchange-head">
        <p className="kicker">Hi {me.name}</p>
        <h1 className="display display--md">{exchange.name}</h1>
        <dl className="facts facts--inline">
          {exchange.budget && (
            <div>
              <dt>Budget</dt>
              <dd>{exchange.budget}</dd>
            </div>
          )}
          {date && (
            <div>
              <dt>Gift swap</dt>
              <dd>
                {date}
                {countdown && <span className="facts__sub">{countdown}</span>}
              </dd>
            </div>
          )}
          <div>
            <dt>Draw</dt>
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
