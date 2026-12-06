// Group management: rename a group, change its budget, and edit its roster.
// Groups are token-owned, like exchanges. There is no delete here yet: the
// server has no delete-group RPC, so nothing deletes a group from this page.
import { useState } from "react";
import { GroupRosterEditor, SavedGroupCard } from "../components/SavedGroups";
import { Icon } from "../components/Icon";
import { Shell } from "../components/Shell";
import { ErrorNote } from "../components/ui";
import { api } from "../lib/api";
import { BUDGETS } from "../lib/catalog";
import { useSavedGroups } from "../lib/groups";
import { Link } from "../lib/router";
import type { SavedGroup, SavedGroupDetail } from "../lib/savedGroups";
import { toast } from "../components/Toast";

export function SavedGroups() {
  const { savedGroups, error, reload } = useSavedGroups();
  const [openId, setOpenId] = useState<string | null>(null);
  const [detail, setDetail] = useState<SavedGroupDetail | null>(null);
  const [detailError, setDetailError] = useState("");
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const open = async (g: SavedGroup) => {
    if (openId === g.id) { setOpenId(null); setDetail(null); return; }
    setOpenId(g.id);
    setDetail(null);
    setDetailError("");
    setLoadingDetail(true);
    try {
      setDetail(await api.getSavedGroup(g.token));
    } catch (e) {
      setDetailError((e as Error).message);
    } finally {
      setLoadingDetail(false);
    }
  };

  return (
    <Shell>
      <div className="page-head">
        <h1 className="section-head__title">Your saved groups</h1>
        <p className="muted page-head__note">
          A group keeps last year's roster and rules, so next year's exchange starts in one tap.
          Only the organizer's private link opens a group.
        </p>
      </div>
      {savedGroups === null && <p className="muted" role="status">Loading your groups…</p>}
      {error && (
        <div className="home__notice" role="status">
          <span>Your groups couldn't load.</span>
          <button type="button" className="btn btn--outline btn--small" disabled={retrying} onClick={async () => { setRetrying(true); try { await reload(); } finally { setRetrying(false); } }}>
            {retrying ? "Retrying…" : "Try again"}
          </button>
        </div>
      )}
      {savedGroups !== null && !error && savedGroups.length === 0 && (
        <div className="empty-state">
          <p className="muted">No saved groups yet. Once you save a group, it shows up here and on your home page.</p>
          <Link href="/home" className="btn btn--green btn--pill">Back to home</Link>
        </div>
      )}
      {savedGroups !== null && savedGroups.length > 0 && (
        <div className="x-list">
          {savedGroups.map((g) => (
            <article key={g.id}>
              <SavedGroupCard group={g} />
              <button type="button" className="btn btn--small btn--outline" aria-expanded={openId === g.id} onClick={() => void open(g)}>
                {openId === g.id ? "Hide details" : "Manage roster and settings"}
                <Icon name={openId === g.id ? "chevronDown" : "chevronRight"} size={16} />
              </button>
              {openId === g.id && (
                <div className="section-stack">
                  {loadingDetail && <p className="muted" role="status">Loading the roster…</p>}
                  {detailError && <ErrorNote>{detailError}</ErrorNote>}
                  {detail && <GroupSettings group={g} detail={detail} onDetail={setDetail} onRenamed={reload} />}
                  {detail && <GroupRosterEditor groupToken={g.token} detail={detail} onDetail={setDetail} />}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </Shell>
  );
}

function GroupSettings({ group, detail, onDetail, onRenamed }: {
  group: SavedGroup; detail: SavedGroupDetail;
  onDetail: (d: SavedGroupDetail) => void; onRenamed: () => Promise<void>;
}) {
  const [name, setName] = useState(detail.name);
  const [budget, setBudget] = useState(detail.budget ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = async () => {
    const nextName = name.trim();
    if (!nextName) { setError("Give your group a name."); return; }
    if (nextName.length > 80) { setError("Keep the name under 80 characters."); return; }
    setBusy(true); setError("");
    try {
      const updated = await api.updateSavedGroup(group.token, { name: nextName, budget });
      onDetail({ ...detail, name: updated.name, budget: updated.budget });
      await onRenamed();
      toast("Group updated");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="panel panel--soft section-stack" aria-label="Group settings">
      <h3 className="subhead"><Icon name="gear" size={18} /> Group settings</h3>
      <div className="form-stack">
        <label className="ffield">
          <span className="ffield__label">Group name</span>
          <input className="ffield__input" maxLength={80} value={name} disabled={busy} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="ffield">
          <span className="ffield__label">Gift budget (USD)</span>
          <span className="ffield__wrap">
            <Icon name="wallet" size={20} className="ffield__icon" />
            <select className="ffield__input ffield__input--icon" value={budget} disabled={busy} onChange={(e) => setBudget(e.target.value)}>
              {BUDGETS.map((b) => <option key={b} value={b}>{b}</option>)}
              {budget && !BUDGETS.includes(budget) && <option value={budget}>{budget}</option>}
              <option value="">No set budget</option>
            </select>
            <Icon name="chevronDown" size={18} className="ffield__caret" />
          </span>
        </label>
        <div>
          <button type="button" className="btn btn--red btn--pill" disabled={busy} onClick={() => void save()}>
            {busy ? "Saving…" : "Save settings"}
          </button>
        </div>
        <ErrorNote>{error}</ErrorNote>
        <p className="muted small">
          Renaming the group never renames its exchanges. Last run: {detail.last_exchange_name ?? "none yet"}.
          {detail.last_exchange_token && <> <Link href={`/p/${detail.last_exchange_token}`}>Open the last exchange</Link></>}
        </p>
      </div>
    </section>
  );
}
