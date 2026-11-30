import { useEffect, useState } from "react";
import { Icon } from "../components/Icon";
import { canNativeShare } from "../components/flow";
import { copyText } from "../components/Toast";
import { api } from "../lib/api";
import { formatShortDate } from "../lib/format";
import { Link } from "../lib/router";
import type { MyView } from "../lib/types";

/** Screen 12: the exchange exists. Invite people or open it. */
export function Ready({ token }: { token: string }) {
  const [view, setView] = useState<MyView | null>(null);
  useEffect(() => {
    document.title = "All set! | Santaclaude";
    api.view(token).then(setView, () => {});
  }, [token]);

  const e = view?.exchange;
  const others = view ? view.participants.filter((p) => !p.is_organizer).length : 0;
  const people = view ? view.participants.filter((p) => p.takes_part).length : 0;
  const url = e?.invite_code ? `${location.origin}/join/${e.invite_code}` : "";
  const drawn = e?.status === "drawn";

  const invite = async () => {
    if (!url || !e) return;
    if (canNativeShare()) {
      try {
        await navigator.share({ title: e.name, text: `Join our Secret Santa, "${e.name}":`, url });
        return;
      } catch {
        // dismissed: fall through to copy
      }
    }
    copyText(url, "Invite link copied. Paste it into your group chat.");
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
            {e?.draw_at && !drawn && <li><Icon name="clock" size={18} /> Draw scheduled for {new Date(e.draw_at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</li>}
          </ul>
        </div>

        <div className="ready__actions">
          {!drawn && (
            <button type="button" className="btn btn--red btn--large btn--pill btn--block" onClick={invite} disabled={!url}>
              Invite Participants <Icon name="share" size={18} />
            </button>
          )}
          <Link href={`/p/${token}`} className="btn btn--ghost-light btn--large btn--pill btn--block">
            View Exchange
          </Link>
        </div>
      </div>
    </div>
  );
}
