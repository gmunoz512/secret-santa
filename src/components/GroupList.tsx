import { useGroups } from "../lib/groups";
import { daysUntil } from "../lib/format";
import { reuseExchangeDraft } from "../lib/wizard";
import { navigate } from "../lib/router";
import { toast } from "./Toast";
import { Link } from "../lib/router";
import { Flor } from "./Flor";
import { GroupCard } from "./GroupCard";
import { Icon } from "./Icon";

export function GroupsHeader({ title, as: Tag = "h2" }: { title: string; as?: "h1" | "h2" }) {
  return (
    <div className="section-head">
      <Tag className="section-head__title">{title}</Tag>
      <Link href="/new/occasion" className="btn btn--red btn--pill section-head__cta">
        <Icon name="plus" /> <span>New exchange</span>
      </Link>
      <Link href="/new/occasion" className="round-btn round-btn--red section-head__plus" aria-label="New exchange">
        <Icon name="plus" />
      </Link>
    </div>
  );
}

export function GroupList({ limit, hideEmpty = false, showRosters = false }: { limit?: number; hideEmpty?: boolean; showRosters?: boolean }) {
  const { groups } = useGroups();
  if (groups === null) return <p className="muted loading">Loading your exchanges…</p>;
  if (groups.length === 0) {
    if (hideEmpty) return null;
    return (
      <div className="empty-card festive-empty">
        <div className="festive-invite__art" aria-hidden="true"><Icon name="sparkle" size={23} /><Flor /><Icon name="sparkle" size={23} /></div>
        <div>
          <h3>No exchanges yet</h3>
          <p className="muted">Create one for your family, friends or team. Got an invite? Open the link they sent you and it'll show up here.</p>
        </div>
        <Link href="/new/occasion" className="btn btn--red btn--pill">
          <Icon name="plus" /> Create an exchange
        </Link>
      </div>
    );
  }
  const shown = limit ? groups.slice(0, limit) : groups;
  const past = shown.filter(g => g.view?.exchange.status === "drawn" && (daysUntil(g.view.exchange.exchange_date) ?? 0) < 0);
  const current = shown.filter(g => !past.includes(g));
  return (
    <div className="section-stack">
      <div className={`x-list${showRosters ? " x-list--rosters" : ""}`}>{current.map(g => <GroupCard key={g.saved.token} group={g} showRoster={showRosters} />)}</div>
      {past.length > 0 && <details className="panel progress-panel"><summary className="subhead">Past exchanges ({past.length})</summary><p className="muted small">Previous drawn exchanges remain available. Reuse creates a new draft, not a new draw.</p><div className="x-list">{past.map(g => <div key={g.saved.token} className="section-stack"><GroupCard group={g} showRoster={showRosters} />{g.view?.me.is_organizer && <button type="button" className="btn btn--green btn--pill" onClick={() => { try { if (sessionStorage.getItem("santaclaude:wizard")) { toast("Finish or discard your current draft before reusing an exchange."); return; } sessionStorage.setItem("santaclaude:wizard", JSON.stringify({state: reuseExchangeDraft(g.view!,new Date()),step:"details"})); navigate("/new/details"); } catch { toast("Could not prepare a new draft"); } }}>Reuse exchange settings</button>}</div>)}</div></details>}
      {limit && groups.length > limit && (
        <Link href="/exchanges" className="see-all">
          See all {groups.length} exchanges <Icon name="chevronRight" size={16} />
        </Link>
      )}
    </div>
  );
}
