import { GroupList, GroupsHeader } from "../components/GroupList";
import { Hero } from "../components/Hero";
import { Icon, type IconName } from "../components/Icon";
import { Shell } from "../components/Shell";
import { Link } from "../lib/router";

const MORE: { href: string; icon: IconName; title: string; line: string }[] = [
  { href: "/new", icon: "plus", title: "Create a new group", line: "Set up another exchange in minutes" },
  { href: "/wishes", icon: "heart", title: "Build your wishlist", line: "Share gift ideas to make gifting easier" },
  { href: "/ideas", icon: "sparkle", title: "Find gift inspiration", line: "Thoughtful ideas for every budget" },
];

export function Home() {
  return (
    <Shell>
      <Hero />
      <hr className="rule" />
      <section aria-labelledby="groups-title" className="home-groups">
        <GroupsHeader />
        <GroupList limit={3} />
      </section>
      <section className="more" aria-labelledby="more-title">
        <h2 id="more-title" className="section-head__title">More from Santaclaude</h2>
        <div className="more__grid">
          {MORE.map((m) => (
            <Link key={m.title} href={m.href} className="more-card">
              <span className="more-card__icon"><Icon name={m.icon} /></span>
              <span className="more-card__text">
                <strong>{m.title}</strong>
                <span>{m.line}</span>
              </span>
              <Icon name="chevronRight" className="more-card__chev" />
            </Link>
          ))}
        </div>
      </section>
    </Shell>
  );
}
