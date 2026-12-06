// Saved groups: the home cards, the roster editor, and the rules carried over.
// Group cards reuse the x-card pattern from GroupCard; the roster reuses the
// people-list rows and check rows from the repeat panel.
import { useRef, useState } from "react";
import { api } from "../lib/api";
import { daysUntil, formatShortDate } from "../lib/format";
import { useSavedGroups } from "../lib/groups";
import { cleanName, nameProblem } from "../lib/names";
import { Link, navigate } from "../lib/router";
import {
  GROUP_START_KEY, droppedExclusions, exclusionNames, groupOccasionLabel, groupThemeImage,
  importedCount, memberExclusions, nextGroupYear, organizerMember, takesPartCount,
  type SavedGroup, type SavedGroupDetail, type SavedGroupMember,
} from "../lib/savedGroups";
import { Icon } from "./Icon";
import { ErrorNote } from "./ui";
import { Initial } from "./flow";
import { toast } from "./Toast";

/** Open the wizard's roster step for this group, discarding any other draft. */
export function beginGroupStart(group: SavedGroup) {
  try {
    sessionStorage.setItem(GROUP_START_KEY, JSON.stringify({ groupToken: group.token }));
    sessionStorage.removeItem("santaclaude:wizard");
  } catch {
    // A blocked session write leaves the wizard without a group; it says so.
  }
  navigate("/new/roster");
}

function groupPill(group: SavedGroup): { label: string; tone: "ready" | "waiting" } {
  if (group.last_exchange_status === "open" && group.last_started_at) return { label: "Exchange in progress", tone: "ready" };
  if (group.last_exchange_status !== "drawn") return { label: "Waiting for the last exchange", tone: "waiting" };
  const until = daysUntil(group.last_exchange_date);
  if (until !== null && until >= 0) return { label: `Next start after ${formatShortDate(group.last_exchange_date) ?? ""}`, tone: "waiting" };
  return { label: "Ready to start", tone: "ready" };
}

/** One saved group: theme thumbnail, name, key facts, status, one-click start. */
export function SavedGroupCard({ group }: { group: SavedGroup }) {
  const year = nextGroupYear(group, new Date());
  const pill = groupPill(group);
  const until = daysUntil(group.last_exchange_date);
  const startable = group.last_exchange_status === "drawn" && until !== null && until < 0 && group.takes_part_count >= 3;
  const facts = [
    `${group.member_count} ${group.member_count === 1 ? "person" : "people"}`,
    group.last_exchange_date ? `Last run ${formatShortDate(group.last_exchange_date)}` : "Never run",
    group.budget ?? "No set budget",
    `${group.exclusion_count} ${group.exclusion_count === 1 ? "restriction" : "restrictions"}`,
  ].filter(Boolean);

  return (
    <article className="x-card">
      <img className="x-card__thumb" src={groupThemeImage(group)} alt="" width={64} height={64} loading="lazy" />
      <div className="x-card__body">
        <h3 className="x-card__title">{group.name}</h3>
        <p className="x-card__meta">{facts.join(" · ")}</p>
        <span className="x-card__tags">
          <span className={`pill pill--${pill.tone}`}>{pill.label}</span>
          {group.avoid_previous && <span className="x-card__role">Avoids last year's matches</span>}
        </span>
      </div>
      <div className="x-card__actions">
        {group.last_exchange_status === "open" && group.last_started_at && group.last_exchange_token ? (
          <Link href={`/p/${group.last_exchange_token}`} className="btn btn--small btn--green btn--pill">Open exchange</Link>
        ) : (
          <button
            type="button" className="btn btn--small btn--red btn--pill" disabled={!startable}
            title={startable ? undefined : group.takes_part_count < 3 ? "Add people until at least three are taking part." : "This group cannot start yet."}
            onClick={() => beginGroupStart(group)}
          >
            Start {year} exchange
          </button>
        )}
      </div>
    </article>
  );
}

/** Home section, between "Your exchanges" and "Start an exchange". Nothing when there are no groups. */
export function SavedGroupsSection() {
  const { savedGroups, error, reload } = useSavedGroups();
  const [retrying, setRetrying] = useState(false);
  if (savedGroups === null) return (
    <section className="home__list" aria-labelledby="home-groups-title" aria-busy="true">
      <div className="section-head">
        <h2 id="home-groups-title" className="section-head__title section-head__title--sm">Your groups</h2>
      </div>
      <div className="home__notice" role="status">Loading your groups…</div>
    </section>
  );
  if (error) return (
    <section className="home__list" aria-labelledby="home-groups-title">
      <div className="section-head">
        <h2 id="home-groups-title" className="section-head__title section-head__title--sm">Your groups</h2>
      </div>
      <div className="home__notice" role="status"><span>Your groups couldn't load.</span><button type="button" className="btn btn--outline btn--small" disabled={retrying} onClick={async () => { setRetrying(true); try { await reload(); } finally { setRetrying(false); } }}>{retrying ? "Retrying…" : "Try again"}</button></div>
    </section>
  );
  if (!savedGroups.length) return null;
  const shown = savedGroups.slice(0, 3);
  return (
    <section className="home__list" aria-labelledby="home-groups-title">
      <div className="section-head">
        <h2 id="home-groups-title" className="section-head__title section-head__title--sm">Your groups</h2>
        {savedGroups.length > 0 && <Link href="/saved-groups" className="see-all">See all <Icon name="chevronRight" size={16} /></Link>}
      </div>
      <div className="x-list">
        {shown.map((g) => <SavedGroupCard key={g.id} group={g} />)}
      </div>
    </section>
  );
}

/** The rules a group start carries over, with the avoid-previous toggle. */
export function GroupRules({ groupToken, detail, onDetail }: { groupToken: string; detail: SavedGroupDetail; onDetail: (d: SavedGroupDetail) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const toggleAvoid = async (enabled: boolean) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError("");
    try {
      await api.updateSavedGroup(groupToken, { avoidPrevious: enabled });
      onDetail({ ...detail, avoid_previous: enabled });
      toast(enabled ? "Last year's matches stay blocked" : "Last year's matches are allowed");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      lock.current = false; setBusy(false);
    }
  };
  const blocked = detail.avoid_previous ? detail.blocked_pair_count : 0;
  return (
    <section className="panel panel--soft section-stack" aria-label="Rules carried over">
      <h3 className="subhead"><Icon name="gift" size={18} /> Rules carried over</h3>
      <ul className="ready__facts">
        <li><Icon name="wallet" size={18} /> {detail.budget ?? "No set budget"}</li>
        <li><Icon name="sparkle" size={18} /> {groupOccasionLabel(detail)} · {detail.theme}</li>
        <li><Icon name="users" size={18} /> {importedCount(detail)} {importedCount(detail) === 1 ? "person" : "people"} in the next exchange</li>
        <li><Icon name="pair" size={18} /> {detail.exclusions.length} {detail.exclusions.length === 1 ? "restriction" : "restrictions"} carried over</li>
        <li><Icon name="shuffle" size={18} /> {blocked ? `${blocked} of last year's pairings stay blocked` : detail.avoid_previous ? "No pairings from last year to block" : "Last year's pairings are not blocked"}</li>
      </ul>
      <label className="check"><input type="checkbox" checked={detail.avoid_previous} disabled={busy} onChange={(e) => void toggleAvoid(e.target.checked)} /><span>Avoid previous matches<span><small>Nobody draws the same person they had last year. Very small groups can make the next draw predictable.</small></span></span></label>
      <ErrorNote>{error}</ErrorNote>
    </section>
  );
}

/**
 * The editable roster: last year's members pre-checked, the organizer named,
 * newcomers marked as having no prior pairing. Every edit saves to the group
 * tables at once, then reloads the group so counts stay true.
 */
export function GroupRosterEditor({ groupToken, detail, onDetail }: { groupToken: string; detail: SavedGroupDetail; onDetail: (d: SavedGroupDetail) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [newName, setNewName] = useState("");
  const [addError, setAddError] = useState("");
  const [exA, setExA] = useState("");
  const [exB, setExB] = useState("");
  const lock = useRef(false);

  const refresh = async () => onDetail(await api.getSavedGroup(groupToken));
  const run = async (fn: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError("");
    try { await fn(); } catch (e) { setError((e as Error).message); }
    finally { lock.current = false; setBusy(false); }
  };

  const toggleTakesPart = (m: SavedGroupMember) => void run(async () => {
    await api.setSavedGroupMember(groupToken, { id: m.id, takesPart: !m.takes_part });
    await refresh();
  });
  const removeMember = (m: SavedGroupMember) => {
    if (!confirm(`Remove ${m.name} from this group? They can be added back by name, but their old pairing is gone.`)) return;
    void run(async () => {
      await api.removeSavedGroupMember(groupToken, m.id);
      await refresh();
      toast(`${m.name} removed from the group`);
    });
  };
  const addMember = () => {
    const problem = nameProblem(newName, detail.members, "");
    if (problem) { setAddError(problem); return; }
    setAddError("");
    void run(async () => {
      await api.setSavedGroupMember(groupToken, { name: cleanName(newName), takesPart: true });
      setNewName("");
      await refresh();
      toast(`${cleanName(newName)} added to the group`);
    });
  };
  const removeExclusion = (aId: string, bId: string) => void run(async () => {
    const rest = memberExclusions(detail, aId).filter((m) => m.id !== bId).map((m) => m.id);
    await api.setSavedGroupMember(groupToken, { id: aId, excludedMemberIds: rest });
    await refresh();
  });
  const addExclusion = () => {
    if (!exA || !exB || exA === exB) { setError("Pick two different people for a restriction."); return; }
    const a = detail.members.find((m) => m.id === exA);
    if (!a) return;
    if (memberExclusions(detail, exA).some((m) => m.id === exB)) { setError("That restriction is already set."); return; }
    void run(async () => {
      const rest = [...memberExclusions(detail, exA).map((m) => m.id), exB];
      await api.setSavedGroupMember(groupToken, { id: exA, excludedMemberIds: rest });
      setExA(""); setExB("");
      await refresh();
    });
  };

  const organizer = organizerMember(detail);
  const dropped = droppedExclusions(detail);
  const newcomers = detail.members.filter((m) => !m.source_participant_id);
  const inDraw = takesPartCount(detail);

  return (
    <div className="form-stack">
      <GroupRules groupToken={groupToken} detail={detail} onDetail={onDetail} />
      <section className="panel panel--soft section-stack" aria-label="Roster">
        <h3 className="subhead"><Icon name="users" size={18} /> Who's in this year?</h3>
        <p className="muted">
          {organizer ? `${organizer.name} is organizing. ` : ""}
          {inDraw} {inDraw === 1 ? "person" : "people"} taking part. Uncheck anyone sitting this one out.
        </p>
        {newcomers.length > 0 && <p className="muted">Anyone new has no prior pairing and no restrictions yet.</p>}
        {dropped.length > 0 && <p className="muted">These restrictions won't carry over: {dropped.map((d) => `${d.a} and ${d.b} (${d.reason})`).join("; ")}.</p>}
        <ul className="people-list">
          {detail.members.map((m) => (
            <li className="people-list__row" key={m.id}>
              <label className="check check--inline" aria-label={`${m.name} takes part`}>
                <input type="checkbox" checked={m.takes_part} disabled={busy} onChange={() => toggleTakesPart(m)} />
                <span className="visually-hidden">{m.name} takes part</span>
              </label>
              <Initial name={m.name} tone={m.is_organizer ? "gold" : "green"} />
              <span className="people-list__name">
                <span>{m.name}</span>
                <small>
                  {[m.is_organizer ? "Organizer" : "", m.source_participant_id ? "" : "New, no prior pairing", m.takes_part ? "" : "Sitting this one out"].filter(Boolean).join(" · ")}
                </small>
              </span>
              <span className="people-list__actions">
                {!m.is_organizer && (
                  <button type="button" className="round-btn" aria-label={`Remove ${m.name}`} disabled={busy} onClick={() => removeMember(m)}>
                    <Icon name="close" size={18} />
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
        <div className="add-person">
          <label className="visually-hidden" htmlFor="group-add-name">Add someone by name</label>
          <input
            id="group-add-name" value={newName} maxLength={60} autoComplete="off" placeholder="Add someone by name"
            disabled={busy} onChange={(e) => { setNewName(e.target.value); setAddError(""); }}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addMember(); } }}
          />
          <button type="button" className="btn btn--green btn--pill" disabled={busy || !cleanName(newName)} onClick={addMember}>
            <Icon name="plus" size={18} /> Add
          </button>
        </div>
        {addError && <p className="name-edit__error" role="alert">{addError}</p>}
        <ErrorNote>{error}</ErrorNote>
      </section>
      <section className="panel panel--soft section-stack" aria-label="Restrictions">
        <h3 className="subhead"><Icon name="pair" size={18} /> Restrictions</h3>
        {detail.exclusions.length === 0 ? (
          <p className="muted">Nobody is kept apart. Add a pair below and they will never draw each other.</p>
        ) : (
          <ul className="people-list">
            {detail.exclusions.map((x) => {
              const [a, b] = exclusionNames(detail, x);
              return (
                <li className="people-list__row" key={`${x.a_member_id}-${x.b_member_id}`}>
                  <span className="people-list__name"><span>{a} and {b} can't gift each other</span></span>
                  <span className="people-list__actions">
                    <button type="button" className="round-btn" aria-label={`Remove the restriction between ${a} and ${b}`} disabled={busy} onClick={() => removeExclusion(x.a_member_id, x.b_member_id)}>
                      <Icon name="close" size={18} />
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        <div className="form-stack">
          <label className="ffield"><span className="ffield__label">Keep apart</span>
            <select className="ffield__input" value={exA} disabled={busy} onChange={(e) => setExA(e.target.value)}>
              <option value="">First person</option>
              {detail.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </label>
          <label className="ffield"><span className="visually-hidden">Second person</span>
            <select className="ffield__input" value={exB} disabled={busy} onChange={(e) => setExB(e.target.value)}>
              <option value="">Second person</option>
              {detail.members.filter((m) => m.id !== exA).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </label>
          <button type="button" className="btn btn--outline btn--pill" disabled={busy || !exA || !exB} onClick={addExclusion}>
            <Icon name="plus" size={18} /> Add restriction
          </button>
        </div>
      </section>
    </div>
  );
}
