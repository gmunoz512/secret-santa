import { useEffect, useState } from "react";
import { themeImage } from "../lib/catalog";
import { api } from "../lib/api";
import type { Theme } from "../lib/types";
import { syncAccountExchanges, useAccount } from "../auth/account";
import { useGroups } from "../lib/groups";
import { Link } from "../lib/router";
import { Icon } from "../components/Icon";
import { listPendingInvites, forgetPendingInvite, refreshPendingInviteCover } from "../lib/pendingInvites";
import { GroupList } from "../components/GroupList";
import { Shell } from "../components/Shell";
import { OpenLink } from "../components/OpenLink";

/** Use exactly the same small theme image as the joined/organizer exchange card. */
function InvitationCover({ theme }: { theme?: Theme }) {
  const src = theme ? themeImage(theme, "sm") : undefined;
  const [failed, setFailed] = useState<string | undefined>();
  return src && src !== failed
    ? <img className="x-card__thumb" src={src} alt="" width={64} height={64} loading="lazy" onError={() => setFailed(src)} />
    : <span className="x-card__thumb x-card__thumb--empty"><Icon name="gift" size={22}/></span>;
}

export function Exchanges() {
  const { refresh, groups } = useGroups();
  const { signedIn } = useAccount();
  const [syncing,setSyncing] = useState(false);
  const [syncNote,setSyncNote] = useState("");
  const recover = async () => {
    if(syncing)return;setSyncing(true);setSyncNote("");
    try {const ok=await syncAccountExchanges();await refresh();setSyncNote(ok?"Account exchanges refreshed.":"Could not refresh account exchanges. Check your connection and try again.");}
    catch {setSyncNote("Could not refresh account exchanges. Check your connection and try again.");}
    finally {setSyncing(false);}
  };
  // Keep cached rosters visible while refreshing on entry, not on the next poll.
  useEffect(() => { void refresh(); }, [refresh]);
  const [invites, setInvites] = useState(listPendingInvites);
  useEffect(() => {
    let active = true;
    // Also hydrate older in-session cards that were saved before themes were stored.
    for (const { code } of listPendingInvites()) {
      void api.getInvite(code).then(latest => {
        if (!active || !latest) return;
        refreshPendingInviteCover(code, latest.name, latest.theme);
        setInvites(listPendingInvites());
      }).catch(() => { /* Keep the last known cover when offline. */ });
    }
    return () => { active = false; };
  }, []);
  const organizerCodes = new Set((groups ?? []).filter(g => g.state === "ok" && g.view?.me.is_organizer).map(g => g.view?.exchange.invite_code));
  const visibleInvites = invites.filter(i => !organizerCodes.has(i.code));
  return (
    <Shell>
      <header className="gg-head gg-head--festive exchanges-page__festive">
        <img className="gg-head__art" src="/img/exchanges-envelopes.svg" width={452} height={403} alt="" />
        <div className="gg-head__copy">
          <div className="festive-heading"><h1 className="gg-title">My Exchanges</h1><span className="festive-heading__rule" aria-hidden="true" /><Link href="/new/occasion" className="round-btn round-btn--red exchanges-page__add" aria-label="New exchange"><Icon name="plus" size={24} /></Link></div>
          <p className="muted gg-sub">Your Secret Santa exchanges, all in one place.</p>
        </div>
      </header>
      <div className="page-head">
        <p className="muted page-head__note">
          Invitations you open stay here during this browser session. Joined exchanges and exchanges saved to your verified account appear here too.
        </p>
        {signedIn && <button type="button" className="btn btn--outline btn--pill" disabled={syncing} onClick={recover}>{syncing?"Refreshing…":"Refresh account exchanges"}</button>}
        {syncNote && <p role="status" className="muted small">{syncNote}</p>}
      </div>
      {visibleInvites.length > 0 && <section className="section-stack" aria-labelledby="pending-invites-title">
        <h2 className="subhead" id="pending-invites-title">Pending invitations</h2>
        <div className="x-list">{visibleInvites.map(invite => <div key={invite.code} className="section-stack">
          <Link href={`/join/${invite.code}`} className="x-card pending-invite-card">
            <InvitationCover theme={invite.theme}/>
            <div className="x-card__body"><h3 className="x-card__title">{invite.name}</h3><p className="x-card__meta">{invite.confirmed ? "Check your email for your private link" : "Open your invitation to join"}</p><span className={`pill pill--${invite.confirmed ? "ready" : "waiting"}`}>{invite.confirmed ? "Confirmed" : "Unconfirmed"}</span></div>
            <Icon name="chevronRight" size={20} className="x-card__chev"/>
          </Link>
          <button type="button" className="btn btn--small btn--outline" aria-label={`Dismiss invitation to ${invite.name}`} onClick={() => { forgetPendingInvite(invite.code); setInvites(listPendingInvites()); }}>Dismiss invitation</button>
        </div>)}</div>
      </section>}
      <GroupList hideEmpty={invites.length > 0} showRosters />
      <OpenLink label="Have a link? Paste it" />
    </Shell>
  );
}
