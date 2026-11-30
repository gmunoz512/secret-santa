import { useState } from "react";
import { api } from "../lib/api";
import { formatShortDate } from "../lib/format";
import { groupStatus, useGroups, type Group } from "../lib/groups";
import { Link, navigate } from "../lib/router";
import { forget } from "../lib/saved";
import { Icon, type IconName } from "./Icon";
import { Popover } from "./Popover";
import { copyText, toast } from "./Toast";

function Stat({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <div className="stat">
      <Icon name={icon} className="stat__icon" />
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export function GroupCard({ group }: { group: Group }) {
  const { reload } = useGroups();
  const [busy, setBusy] = useState(false);
  const { saved, view } = group;
  const page = `/p/${saved.token}`;

  if (!view) {
    return (
      <article className="group-card group-card--muted">
        <div className="group-card__head">
          <span className="group-card__icon"><Icon name="gift" size={24} /></span>
          <div className="group-card__titles">
            <h3 className="group-card__title">{saved.name}</h3>
            <p className="group-card__sub">
              {group.state === "gone"
                ? "This link no longer works. You may have been removed from the group."
                : "Couldn't load this group. Check your connection."}
            </p>
          </div>
        </div>
        {group.state === "gone" && (
          <div className="group-card__actions">
            <button type="button" className="btn btn--outline" onClick={() => forget(saved.token)}>
              <Icon name="trash" /> Remove from this device
            </button>
          </div>
        )}
      </article>
    );
  }

  const { exchange, me, participants } = view;
  const status = groupStatus(view);
  const inDraw = participants.filter((p) => p.takes_part).length;
  const drawn = exchange.status === "drawn";
  const inviteUrl = exchange.invite_code ? `${location.origin}/join/${exchange.invite_code}` : null;

  const draw = async () => {
    if (!confirm(`Draw names for ${exchange.name}? The group gets locked and everyone can see who they drew.`)) return;
    setBusy(true);
    try {
      await api.draw(saved.token);
      toast("Names drawn. Tell everyone to open their page.");
      await reload();
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const invite = async () => {
    if (!inviteUrl) return;
    if ("share" in navigator && matchMedia("(pointer: coarse)").matches) {
      navigator.share({ title: exchange.name, text: `Join our Secret Santa: ${exchange.name}`, url: inviteUrl }).catch(() => {});
    } else {
      copyText(inviteUrl, "Invite link copied");
    }
  };

  let primary;
  if (me.is_organizer && !drawn) {
    primary = (
      <button type="button" className="btn btn--red" disabled={busy || inDraw < 3} onClick={draw} title={inDraw < 3 ? "You need at least 3 people" : undefined}>
        <Icon name="shuffle" /> {busy ? "Drawing…" : "Draw names"}
      </button>
    );
  } else if (drawn && me.takes_part) {
    primary = (
      <Link href={`${page}?tab=match`} className="btn btn--red">
        <Icon name="gift" /> See your match
      </Link>
    );
  } else {
    primary = (
      <Link href={page} className="btn btn--red">
        <Icon name="layers" /> Open group
      </Link>
    );
  }

  return (
    <article className="group-card">
      <div className="group-card__head">
        <span className="group-card__icon"><Icon name="gift" size={24} /></span>
        <div className="group-card__titles">
          <h3 className="group-card__title">
            <Link href={page}>{exchange.name}</Link>
          </h3>
          <p className="group-card__sub">
            {exchange.message?.split("\n")[0] || (me.is_organizer ? "You're organizing" : `Organized by ${exchange.organizer_name ?? "a friend"}`)}
          </p>
          <span className={`pill pill--${status.tone}`}>{status.label}</span>
        </div>
        {group.unread > 0 && (
          <Link href={`${page}?tab=match`} className="group-card__unread">
            {group.unread} new
          </Link>
        )}
      </div>

      <dl className="stats">
        <Stat icon="calendar" label="Exchange date" value={formatShortDate(exchange.exchange_date) ?? "Not set"} />
        <Stat icon="wallet" label="Budget" value={exchange.budget ?? "Not set"} />
        <Stat icon="users" label="Participants" value={String(inDraw)} />
        <Stat icon="clock" label="Draw status" value={drawn ? "Names drawn" : "Not drawn yet"} />
      </dl>

      <div className="group-card__actions">
        <div className="group-card__primary">{primary}</div>
        <Link href={`/wishes#${saved.token}`} className="btn btn--outline">
          <Icon name="heart" /> <span className="long">View wishlists</span><span className="short">Wishlists</span>
        </Link>
        {inviteUrl && !drawn ? (
          <button type="button" className="btn btn--outline" onClick={invite}>
            <Icon name="send" /> <span className="long">Invite people</span><span className="short">Invite</span>
          </button>
        ) : (
          <Link href={page} className="btn btn--outline">
            <Icon name="layers" /> <span className="long">Open group</span><span className="short">Open</span>
          </Link>
        )}
        <Popover
          label={`More options for ${exchange.name}`}
          className="group-card__more"
          button={<span className="btn btn--outline btn--square"><Icon name="more" /></span>}
        >
          {(close) => (
            <div className="menu">
              <button type="button" className="menu__item" onClick={() => { close(); navigate(page); }}>
                <Icon name="layers" /><span>Open group page</span>
              </button>
              <button type="button" className="menu__item" onClick={() => { close(); copyText(`${location.origin}${page}`, "Your private link is copied. Keep it to yourself."); }}>
                <Icon name="link" /><span>Copy my private link</span>
              </button>
              <button
                type="button"
                className="menu__item menu__item--danger"
                onClick={() => {
                  close();
                  if (confirm(`Remove ${exchange.name} from this device? You can get back in with your private link.`)) forget(saved.token);
                }}
              >
                <Icon name="trash" /><span>Remove from this device</span>
              </button>
            </div>
          )}
        </Popover>
      </div>
    </article>
  );
}
