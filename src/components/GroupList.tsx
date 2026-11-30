import { useGroups } from "../lib/groups";
import { Link } from "../lib/router";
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

export function GroupList({ limit }: { limit?: number }) {
  const { groups } = useGroups();
  if (groups === null) return <p className="muted loading">Loading your exchanges…</p>;
  if (groups.length === 0) {
    return (
      <div className="empty-card">
        <span className="group-card__icon"><Icon name="gift" size={24} /></span>
        <div>
          <h3>No exchanges here yet</h3>
          <p className="muted">Create one for your family, friends or team. Got an invite? Open the link they sent you and it'll show up here.</p>
        </div>
        <Link href="/new/occasion" className="btn btn--red btn--pill">
          <Icon name="plus" /> Create an exchange
        </Link>
      </div>
    );
  }
  const shown = limit ? groups.slice(0, limit) : groups;
  return (
    <div className="x-list">
      {shown.map((g) => (
        <GroupCard key={g.saved.token} group={g} />
      ))}
      {limit && groups.length > limit && (
        <Link href="/exchanges" className="see-all">
          See all {groups.length} exchanges <Icon name="chevronRight" size={16} />
        </Link>
      )}
    </div>
  );
}
