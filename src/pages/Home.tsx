import { useEffect } from "react";
import { HomeExchanges } from "../components/HomeExchanges";
import { Icon } from "../components/Icon";
import { Shell } from "../components/Shell";
import { Link, navigate } from "../lib/router";
import { getDisplayName, isOnboarded } from "../lib/saved";
import { useGroups } from "../lib/groups";
import { useAccount } from "../auth/account";

/** Screen 4: greeting, the two ways to start, then your exchanges. */
export function Home() {
  const { groups } = useGroups();
  const { signedIn } = useAccount();
  const name = signedIn ? getDisplayName().split(" ")[0] : "";

  useEffect(() => {
    if (!isOnboarded()) navigate("/start", { replace: true });
  }, []);

  return (
    <Shell>
      <section className="home">
        <div className={signedIn ? "home__hello" : "home__hello home__hello--festive"}>
          <h1 className={signedIn ? "home__hi" : "visually-hidden"}>
            {signedIn ? <>Hi{name ? `, ${name}` : " there"}! <span aria-hidden="true">👋</span></> : "Ho ho ho!"}
          </h1>
          <p className="muted">Invite your group, draw names, and share wishlists.</p>
        </div>

        <div className="home__cards">
          <Link href="/new/occasion" className="start-card start-card--red">
            <span className="start-card__icon"><Icon name="gift" size={26} /></span>
            <span className="start-card__text">
              <span className="start-card__row">
                <span className="start-card__title">Create New Exchange</span>
                <Icon name="chevronRight" size={20} className="start-card__chev" />
              </span>
              <span className="start-card__sub">Occasion, budget, invites and the draw, step by step.</span>
            </span>
          </Link>
          <Link href="/quick" className="start-card start-card--photo">
            <img src="/img/quickstart.webp" alt="" className="start-card__bg" width={1024} height={576} />
            <span className="start-card__shade" />
            <span className="start-card__icon"><Icon name="santaHat" size={30} /></span>
            <span className="start-card__text">
              <span className="start-card__row">
                <span className="start-card__title">Quick Start Secret Santa</span>
                <Icon name="chevronRight" size={20} className="start-card__chev" />
              </span>
              <span className="start-card__sub">Set it up in under 2&nbsp;minutes.</span>
            </span>
          </Link>
        </div>

        {groups && groups.length > 0 && (
          <div className="home__list">
            <div className="section-head">
              <h2 className="section-head__title section-head__title--sm">Your exchanges</h2>
              <Link href="/exchanges" className="see-all">See all <Icon name="chevronRight" size={16} /></Link>
            </div>
            <HomeExchanges limit={3} />
          </div>
        )}
      </section>
    </Shell>
  );
}
