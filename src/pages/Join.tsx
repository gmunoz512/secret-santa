import { useEffect, useRef, useState, type FormEvent } from "react";
import { CONFIRMATION_ROSTERS, partitionInviteRoster } from "../lib/confirmationRosters";
import { forgetPendingInvite, listPendingInvites, rememberPendingInvite, refreshPendingInviteCover } from "../lib/pendingInvites";
import { checkContact, emptyContact } from "../lib/contact";
import { InviteHead } from "../components/InviteHead";
import { useSendingStatus } from "../components/Delivery";
import { EntryLoading } from "../components/EntryArtwork";
import { Shell } from "../components/Shell";
import { ErrorNote, Field } from "../components/ui";
import { Initial, Sheet } from "../components/flow";
import { Icon } from "../components/Icon";
import { api } from "../lib/api";
import { refFromSearch, visitorId } from "../lib/referral";
import { useGroups } from "../lib/groups";
import { Link, navigate } from "../lib/router";
import { getDisplayName, markOnboarded, remember, setDisplayName } from "../lib/saved";
import type { Invite } from "../lib/types";
import { NotFound } from "./NotFound";

/** Merely reading a general invitation never claims a participant. */
export function Join({ code }: { code: string }) {
  const sending = useSendingStatus();
  const { groups } = useGroups();
  const organizer = groups?.find(g => g.state === "ok" && g.view?.me.is_organizer && g.view.exchange.invite_code === code);
  useEffect(() => { if (organizer) forgetPendingInvite(code); }, [organizer, code]);
  const memberRef = useRef(false);
  useEffect(() => { memberRef.current = !!groups?.some(g => g.state === "ok" && g.view?.exchange.invite_code === code); }, [groups, code]);
  const [invite, setInvite] = useState<Invite | null>(null);
  const [loadError, setLoadError] = useState("");
  const [name, setName] = useState(getDisplayName);
  const [email, setEmail] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [yes, setYes] = useState(false);
  const [adding, setAdding] = useState(false);
  const [confirmed, setConfirmed] = useState(() => listPendingInvites().some(row => row.code === code && row.confirmed));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api.getInvite(code).then(
      (i) => {
        if (!active) return;
        if (!i) {
          forgetPendingInvite(code);
          setLoadError("This invite link isn't valid. Check you copied all of it, or ask the organizer to send it again.");
          return;
        }
        rememberPendingInvite(code, i.name, false, i.theme);
        setInvite(i);
        // Log that someone opened a shared invite (once per browser per sharer). Members of this exchange don't count.
        const ref = refFromSearch(location.search);
        if (ref && !memberRef.current) void api.recordInvite(code, ref, "open", visitorId());
        document.title = `Join ${i.name} | Santaclo`;
      },
      (e) => { if (active) setLoadError((e as Error).message); },
    );
    return () => { active = false; };
  }, [code]);

  if (loadError) return <NotFound message={loadError} />;
  if (!invite) return <EntryLoading label="Opening invite…" />;

  const closed = invite.status !== "open";
  const roster = invite.roster ?? [];
  const { santa, naughty } = partitionInviteRoster(roster);
  const [santaMeta, naughtyMeta] = CONFIRMATION_ROSTERS;
  const resetDialog = () => { if (!busy) { setSelected(null); setYes(false); setEmail(""); setError(""); } };
  const choose = (nickname: string) => { setSelected(nickname); setYes(false); setEmail(""); setError(""); setAdding(false); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || closed || confirmed) return;
    if (selected && sending?.email !== true) { setError("Email delivery is unavailable. Ask the organizer for a personal invitation instead."); return; }
    const c = checkContact({ ...emptyContact("email"), text: email }, true);
    if (!c.ok || !c.contact) { setError(c.ok ? "Enter your email." : c.error); return; }
    const joiningName = selected ?? name.trim();
    if (!joiningName) { setError("Enter your name."); return; }
    setBusy(true);
    setError("");
    try {
      if (selected) {
        const result = await api.confirmInvitedName(code, selected, c.contact.value);
        if (!result.confirmed) throw new Error("Could not confirm your spot. Try again.");
        rememberPendingInvite(code, invite.name, true, invite.theme);
        setConfirmed(true);
        setInvite(current => current ? { ...current, roster: (current.roster ?? []).map(person => person.name === selected ? { ...person, confirmed: true } : person) } : current);
        setSelected(null);
        setYes(false);
        setEmail("");
        void api.getInvite(code).then(latest => { if (latest) { setInvite(latest); refreshPendingInviteCover(code, latest.name, latest.theme); } }).catch(() => {});
      } else {
        const { token } = await api.join(code, joiningName, c.contact);
        remember({ token, name: invite.name, me: joiningName });
        const ref = refFromSearch(location.search);
        if (ref) void api.recordInvite(code, ref, "join", visitorId(), token);
        forgetPendingInvite(code);
        markOnboarded();
        if (!localStorage.getItem("santaclaude:name")) setDisplayName(joiningName);
        navigate(`/p/${token}?welcome=joined`, { replace: true });
      }
    } catch (err) {
      setError((err as Error).message);
    } finally { setBusy(false); }
  };

  return (
    <Shell>
      <div className="join-page">
        <InviteHead e={invite} people={invite.people.length} />
        <div className="join-page__side">
          {organizer && <section className="panel form-stack"><h2 className="subhead">You organize this exchange</h2><p className="muted">This is the shared invitation. Open your private dashboard to manage participants, edit details or draw names.</p><Link className="btn btn--green btn--pill btn--block" href={`/p/${organizer.saved.token}`}>Open organizer dashboard</Link></section>}
          {invite.roster ? <>
            <section className="panel santa-roster" aria-labelledby="santa-list-title">
              <div className="santa-roster__head"><h2 className="subhead" id="santa-list-title"><img className="santa-roster__art" src={`/img/${santaMeta.art}`} alt="" width={44} height={44}/>{santaMeta.title}</h2><span className="pill pill--ready">{santa.length} {santaMeta.label}</span></div>
              {santa.length ? <ul className="santa-roster__rows">{santa.map(person => <li key={person.name} className="santa-roster__row"><Initial name={person.name}/><span>{person.name}</span><Icon name="check" size={18}/></li>)}</ul> : <p className="muted">{santaMeta.empty}</p>}
            </section>
            <section className="panel santa-roster" aria-labelledby="naughty-list-title">
              <div className="santa-roster__head"><h2 className="subhead" id="naughty-list-title"><img className="santa-roster__art" src={`/img/${naughtyMeta.art}`} alt="" width={44} height={44}/>{naughtyMeta.title}</h2><span className="pill pill--waiting">{naughty.length} {naughtyMeta.label}</span></div>
              {naughty.length ? <>
                {!organizer && !closed && !confirmed && <p className="muted small">{sending?.email === true ? "Tap your name to confirm you're joining." : "Email delivery is unavailable or still being checked. Ask the organizer for your personal invitation so you can open your private page without email."}</p>}
                <ul className="santa-roster__rows">{naughty.map(person => <li key={person.name}>{organizer || closed || confirmed ? <div className="santa-roster__row"><Initial name={person.name} tone="red"/><span>{person.name}</span><small>Unconfirmed</small></div> : <button className="santa-roster__row santa-roster__pick" type="button" disabled={sending?.email !== true} onClick={() => choose(person.name)} aria-label={`Confirm as ${person.name}`}><Initial name={person.name} tone="red"/><span>{person.name}</span><Icon name="chevronRight" size={18}/></button>}</li>)}</ul>
              </> : <p className="muted">{naughtyMeta.empty}</p>}
            </section>
          </> : <section className="panel"><h2 className="subhead">Guest list</h2><p className="muted">Confirmation status is temporarily unavailable. Refresh to try again.</p></section>}
          {organizer ? null : confirmed ? <section className="panel form-stack" role="status">
            <h2 className="subhead">You're confirmed!</h2>
            <p className="muted">Your spot is confirmed. {sending?.email === true ? "Check your email for your private exchange link, including your spam folder." : "If your email does not arrive, ask your organizer to resend your private link when email sending is restored."} Only your private link opens your personal exchange page.</p>
            <Link href="/exchanges" className="btn btn--green btn--pill btn--block">My exchanges</Link>
          </section> : closed ? (
            <section className="panel"><h2 className="subhead">Names are already drawn</h2><p className="muted">This exchange is closed to new people. Ask {invite.organizer_name ?? "the organizer"} if you should be in it.</p></section>
          ) : (
            <section className="panel form-stack">
              <h2 className="subhead">Not on the list?</h2>
              {!adding ? <button type="button" className="btn btn--outline btn--pill btn--block" onClick={() => { setAdding(true); setEmail(""); setError(""); }}>Join as a new guest</button> : <form className="form-stack" onSubmit={submit}>
                <Field label="Your name" required maxLength={60} autoComplete="name" value={name} onChange={e => setName(e.target.value)}/>
                <Field label="Your email" type="email" required maxLength={200} autoComplete="email" value={email} onChange={e => setEmail(e.target.value)}/>
                <ErrorNote>{error}</ErrorNote>
                <button className="btn btn--red btn--large btn--pill btn--block" disabled={busy}>{busy ? "Joining…" : "Join exchange"}</button>
              </form>}
            </section>
          )}
        </div>
      </div>
      <Sheet open={selected !== null} onClose={resetDialog} title="Confirm participation?">
        <div className="form-stack">
          <p className="muted">Are you <strong>{selected}</strong>?</p>
          {!yes ? <div className="santa-confirm-actions">
            <button type="button" className="btn btn--outline btn--pill" onClick={resetDialog}>No</button>
            <button type="button" className="btn btn--green btn--pill" onClick={() => setYes(true)}>Yes, that's me</button>
          </div> : <form className="form-stack" onSubmit={submit}>
            <Field label="Your email" type="email" required maxLength={200} autoComplete="email" value={email} onChange={e => { setEmail(e.target.value); setError(""); }}/>
            <p className="muted small">{sending?.email === true ? "We'll email your private link to this address." : "Email delivery is not confirmed right now. Close this dialog and ask your organizer for a personal invitation."} If the organizer saved an email for you, use that email. <Link href="/privacy">Privacy &amp; data use</Link>.</p>
            <ErrorNote>{error}</ErrorNote>
            <button className="btn btn--red btn--large btn--pill btn--block" disabled={busy || sending?.email !== true}>{busy ? "Confirming…" : "Confirm participation"}</button>
          </form>}
        </div>
      </Sheet>
    </Shell>
  );
}
