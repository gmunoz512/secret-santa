// "Save as a group" on a drawn exchange's page (Details section): the first
// caller of create_saved_group. The organizer saves the drawn roster and its
// restrictions as a token-owned group, with last year's pairings blocked, and
// gets the group page link plus the one-time keep-your-link nudge. When the
// exchange already has a group, it points at that group instead of saving
// a second one. There is no per-group address: the group lives on the
// /saved-groups page and under "Your groups" on home, reached through the
// organizer's private exchange link, so the nudge says so plainly.
import { useEffect, useState } from "react";
import { useAccount } from "../auth/account";
import { Icon } from "./Icon";
import { ErrorNote, ShareLink } from "./ui";
import { api } from "../lib/api";
import { Link } from "../lib/router";
import {
  defaultSaveGroupName, needsAvoidPreviousOn, saveGroupCarryover,
} from "../lib/savedGroups";
import { toast } from "./Toast";
import type { MyView } from "../lib/types";

type ExistingGroup = { id: string; name: string; token: string };

export function SaveAsGroupPanel({ token, view }: { token: string; view: MyView }) {
  const { exchange, participants, exclusions } = view;
  const { signedIn } = useAccount();
  const carryover = saveGroupCarryover(participants, exclusions);
  const [existing, setExisting] = useState<ExistingGroup | null | undefined>(undefined);
  const [checkError, setCheckError] = useState("");
  const [avoidOn, setAvoidOn] = useState(false);
  const [name, setName] = useState(() => defaultSaveGroupName(exchange.name));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<{ id: string; name: string } | null>(null);
  const [avoidNote, setAvoidNote] = useState("");

  const check = async () => {
    setCheckError("");
    try {
      setExisting(await api.exchangeGroup(token));
    } catch (e) {
      setCheckError((e as Error).message);
      return;
    }
    // The avoid rule is best effort: if it cannot be read, the save turns
    // it on after creation, so a failed read never blocks saving.
    try {
      const info = await api.repeatExchangeInfo(token);
      setAvoidOn(info.avoid_previous);
    } catch {
      setAvoidOn(false);
    }
  };

  useEffect(() => {
    let live = true;
    void (async () => { if (live) await check(); })();
    return () => { live = false; };
    // The token is the exchange; a new one remounts the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const save = async () => {
    const nextName = defaultSaveGroupName(name);
    if (!nextName) { setError("Give your group a name."); return; }
    setBusy(true);
    setError("");
    setAvoidNote("");
    try {
      const created = await api.createSavedGroup(token, nextName);
      if (needsAvoidPreviousOn(avoidOn)) {
        try {
          await api.updateSavedGroup(created.token, { avoidPrevious: true });
        } catch {
          setAvoidNote("The group is saved, but last year's pairings could not be blocked automatically. Turn on 'Avoid previous matches' from the group page.");
        }
      }
      setSaved({ id: created.id, name: nextName });
      toast("Group saved for next year");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (existing === undefined) {
    return (
      <section className="panel" aria-label="Save as a group">
        <h3 className="subhead"><Icon name="users" size={18} /> Save this group for next year</h3>
        {checkError ? (
          <>
            <p className="muted">Couldn't check whether this exchange is already saved.</p>
            <ErrorNote>{checkError}</ErrorNote>
            <button type="button" className="btn btn--outline btn--pill" disabled={busy} onClick={() => void check()}>Try again</button>
          </>
        ) : (
          <p className="muted" role="status">Checking whether this exchange is already saved…</p>
        )}
      </section>
    );
  }

  if (existing) {
    return (
      <section className="panel" aria-label="Already saved as a group">
        <h3 className="subhead"><Icon name="check" size={18} /> Already saved as a group</h3>
        <p className="muted">{existing.name} is saved. Start next year's exchange from the group when this exchange is finished.</p>
        <div className="row">
          <Link href="/saved-groups" className="btn btn--red btn--pill">Manage your group</Link>
          <Link href="/home" className="btn btn--outline btn--pill">Your groups</Link>
        </div>
      </section>
    );
  }

  if (saved) {
    return (
      <section className="panel" aria-label="Group saved">
        <h3 className="subhead"><Icon name="check" size={18} /> Group saved</h3>
        <ul className="ready__facts">
          <li><Icon name="users" size={18} /> {saved.name} · {carryover.memberCount} {carryover.memberCount === 1 ? "person" : "people"}</li>
          <li><Icon name="pair" size={18} /> {carryover.exclusionCount} {carryover.exclusionCount === 1 ? "restriction" : "restrictions"} carried over</li>
          <li><Icon name="shuffle" size={18} /> {avoidNote ? "Last year's pairings are not blocked yet" : "Last year's pairings stay blocked"}</li>
        </ul>
        {avoidNote && <ErrorNote>{avoidNote}</ErrorNote>}
        <ShareLink url={`${location.origin}/saved-groups`} label="Group page link" shareText={`Our saved group: ${saved.name}`} />
        <p className="muted small">
          There is no account holding this group. Keep your private exchange link safe: it is the way back to this group on a new device.
          If you lose it, use LostLink on the start page.
          {signedIn ? " It also follows your signed-in account." : <> Or <Link href="/signin">sign in</Link> so the group follows your account.</>}
        </p>
        <div className="row">
          <Link href="/saved-groups" className="btn btn--red btn--pill">Manage your group</Link>
          <Link href="/home" className="btn btn--outline btn--pill">See it under Your groups</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="panel" aria-label="Save as a group">
      <h3 className="subhead"><Icon name="users" size={18} /> Save this group for next year</h3>
      <p className="muted">Keep this roster and its rules, so next year's exchange starts in one tap.</p>
      <ul className="ready__facts">
        <li><Icon name="users" size={18} /> {carryover.memberCount} {carryover.memberCount === 1 ? "person" : "people"} in the roster{carryover.sittingOutCount > 0 ? ` · ${carryover.sittingOutCount} sitting this one out` : ""}</li>
        <li><Icon name="pair" size={18} /> {carryover.exclusionCount === 0 ? "No restrictions to carry over" : `${carryover.exclusionCount} ${carryover.exclusionCount === 1 ? "restriction" : "restrictions"} carried over`}</li>
        <li><Icon name="shuffle" size={18} /> {avoidOn ? "Last year's pairings are already blocked for this exchange" : "Last year's pairings will stay blocked"}</li>
      </ul>
      <div className="form-stack">
        <label className="ffield">
          <span className="ffield__label">Group name</span>
          <input className="ffield__input" maxLength={80} value={name} disabled={busy} onChange={(e) => setName(e.target.value)} />
        </label>
        <div>
          <button type="button" className="btn btn--red btn--pill" disabled={busy || !defaultSaveGroupName(name)} onClick={() => void save()}>
            {busy ? "Saving…" : "Save as a group"}
          </button>
        </div>
        <ErrorNote>{error}</ErrorNote>
        <p className="muted small">The group shows up under Your groups on your home page, and on the saved groups page.</p>
      </div>
    </section>
  );
}
