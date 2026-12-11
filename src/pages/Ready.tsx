import { useEffect, useState } from "react";
import { Icon } from "../components/Icon";
import { toast } from "../components/Toast";
import { PRIVATE_LINK_REFUSED, copyInvite, inviteLink, shareInvite } from "../lib/shareSafe";
import { api } from "../lib/api";
import { dateTimeLabel, formatShortDate } from "../lib/format";
import { Link } from "../lib/router";
import { remember } from "../lib/saved";
import { GROUP_STARTED_KEY, type GroupStartedSummary } from "../lib/savedGroups";
import type { MyView } from "../lib/types";

/** The wizard leaves the carried-over summary here, read once. */
function readGroupStarted(token: string): GroupStartedSummary | null {
  try {
    const raw = sessionStorage.getItem(GROUP_STARTED_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(GROUP_STARTED_KEY);
    const parsed = JSON.parse(raw) as GroupStartedSummary;
    return parsed.token === token ? parsed : null;
  } catch {
    return null;
  }
}

/** Screen 12: the exchange exists. Invite people or open it. */
export function Ready({ token }: { token: string }) {
  const [view, setView] = useState<MyView | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "gone" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [groupStarted] = useState(() => readGroupStarted(token));
  useEffect(() => {
    let live = true;
    document.title = "Exchange confirmation | Santaclo";
    api.view(token).then((v) => { if (live) { if (v) remember({ token, name: v.exchange.name, me: v.me.name }); setView(v); setState(v ? "ready" : "gone"); } }, () => { if (live) setState("error"); });
    return () => { live = false; };
  }, [token, attempt]);

  if (state !== "ready" || !view) return (
    <div className="ready"><div className="ready__inner">
      <h1 className="ready__title">{state === "loading" ? "Opening your exchange…" : state === "gone" ? "Exchange not found" : "Couldn't load your exchange"}</h1>
      <p className="ready__sub" role="status">{state === "loading" ? "Checking that everything is ready." : "Your exchange may already exist. Don't create it again. Check your connection or recover your private link."}</p>
      {state !== "loading" && <button type="button" className="btn btn--red btn--pill btn--block" onClick={() => { setState("loading"); setAttempt((n) => n + 1); }}>Try again</button>}
      <Link href="/exchanges" className="btn btn--ghost-light btn--pill btn--block">My exchanges</Link>
    </div></div>
  );

  const e = view.exchange;
  const others = view ? view.participants.filter((p) => !p.is_organizer).length : 0;
  const people = view ? view.participants.filter((p) => p.takes_part).length : 0;
  const url = inviteLink(location.origin, e?.invite_code, view?.me.ref) ?? "";
  const drawn = e?.status === "drawn";

  const invite = async () => {
    if (!url || !e) return;
    const r = await shareInvite({ title: e.name, text: `Join our Secret Santa, "${e.name}":`, url });
    if (r === "shared") return;
    const c = await copyInvite(url);
    if (c === "copied") toast("Invite link copied. Paste it into your group chat.");
    else if (c === "failed") window.prompt("Copy this invite link", url);
    else toast(PRIVATE_LINK_REFUSED);
  };

  return (
    <div className="ready">
      <div className="ready__inner">
        <div className="ready__gift" aria-hidden="true">
          <span className="ready__spark ready__spark--1" />
          <span className="ready__spark ready__spark--2" />
          <span className="ready__spark ready__spark--3" />
          <Icon name="gift" size={64} strokeWidth={1.3} />
        </div>
        <h1 className="ready__title">All Set!</h1>
        <p className="ready__sub">Your exchange is ready.</p>

        <div className="ready__card">
          <div className="ready__card-head">
            <span className="ready__card-icon"><Icon name="gift" size={26} /></span>
            <h2>{e?.name ?? "Your exchange"}</h2>
          </div>
          <ul className="ready__facts">
            <li><Icon name="calendar" size={18} /> {formatShortDate(e?.exchange_date) ?? "Date not set"}</li>
            <li><Icon name="wallet" size={18} /> {e?.budget ?? "No set budget"}</li>
            <li>
              <Icon name="users" size={18} />{" "}
              {drawn ? "Names drawn. Everyone can see their match." : others === 0 ? "Just you so far. Invite your people next." : `${people} ${people === 1 ? "person" : "people"} in so far. Invite the rest.`}
            </li>
            {e?.draw_at && !drawn && <li><Icon name="clock" size={18} /> Draw scheduled for {dateTimeLabel(e.draw_at)}</li>}
          </ul>
        </div>

        {groupStarted && (
          <div className="ready__card">
            <div className="ready__card-head">
              <span className="ready__card-icon"><Icon name="users" size={26} /></span>
              <h2>Carried over from {groupStarted.groupName}</h2>
            </div>
            <ul className="ready__facts">
              <li><Icon name="users" size={18} /> {groupStarted.membersImported} {groupStarted.membersImported === 1 ? "person" : "people"} imported from last year</li>
              <li><Icon name="pair" size={18} /> {groupStarted.exclusionsCopied} {groupStarted.exclusionsCopied === 1 ? "restriction" : "restrictions"} copied</li>
              {groupStarted.avoidPrevious && <li><Icon name="shuffle" size={18} /> {groupStarted.blockedPairs} of last year's pairings blocked</li>}
              <li><Icon name="check" size={18} /> Your group is saved for next year.</li>
            </ul>
          </div>
        )}

        <div className="ready__actions">
          {!drawn && (
            <button type="button" className="btn btn--red btn--large btn--pill btn--block" onClick={invite} disabled={!url}>
              Invite Participants <Icon name="share" size={18} />
            </button>
          )}
          {!drawn && view.me.is_organizer && <Link href={`/p/${token}/manage`} className="btn btn--ghost-light btn--large btn--pill btn--block">Manage People &amp; Restrictions</Link>}
          {groupStarted && <Link href="/saved-groups" className="btn btn--ghost-light btn--large btn--pill btn--block">Manage your group</Link>}
          <Link href={`/p/${token}`} className="btn btn--ghost-light btn--large btn--pill btn--block">
            View Exchange
          </Link>
        </div>
      </div>
    </div>
  );
}
