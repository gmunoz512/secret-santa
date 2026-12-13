import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { api } from "./api";
import { signedInAccountId, subscribeToSession } from "../auth/session";
import { createExchangeReader } from "./exchangeReads";
import { mapConcurrent } from "./mapConcurrent";
import { getSeen, listSaved, onDeviceChange, remember, type Saved } from "./saved";
import { prioritizeSavedGroups, type SavedGroup } from "./savedGroups";
import type { MyView } from "./types";

/** ok: loaded. gone: the saved link no longer works. offline: couldn't reach the server. */
export type Group = { saved: Saved; view: MyView | null; state: "ok" | "gone" | "offline"; unread: number };

export function incomingCount(view: MyView): number {
  const theirs = (list: { mine: boolean }[] | undefined) => (list ?? []).filter((m) => !m.mine).length;
  return theirs(view.giftee?.thread) + theirs(view.santa?.thread);
}

export type GroupStatus = { label: string; tone: "ready" | "waiting" | "drawn" };

export function groupStatus(view: MyView): GroupStatus {
  const inDraw = view.participants.filter((p) => p.takes_part).length;
  if (view.exchange.status === "drawn") return { label: "Names Drawn", tone: "drawn" };
  if (view.exchange.draw_at) return { label: "Draw scheduled", tone: "ready" };
  if (!view.me.is_organizer) return { label: "Waiting for the draw", tone: "waiting" };
  if (inDraw < 3) return { label: "Setup in progress", tone: "waiting" };
  return { label: "Ready to draw", tone: "ready" };
}

type Ctx = {
  groups: Group[] | null;
  reload: () => Promise<void>;
  refresh: () => Promise<void>;
  readExchange: (token: string, force?: boolean) => Promise<MyView | null>;
};
const GroupsContext = createContext<Ctx>({
  groups: null, reload: async () => {}, refresh: async () => {}, readExchange: api.view,
});

/** Loads every exchange saved on this device, once, for the whole app. */
export function GroupsProvider({ children }: { children: ReactNode }) {
  const [groups, setGroups] = useState<Group[] | null>(null);

  const version = useRef(0);
  const [reader] = useState(() => createExchangeReader(api.viewSnapshot));
  const identity = useRef(signedInAccountId());
  const syncIdentity = useCallback(() => {
    const next = signedInAccountId();
    if (identity.current !== next) {
      identity.current = next;
      version.current++;
      reader.clear();
      setGroups(null);
    }
  }, [reader]);

  const readExchange = useCallback((token: string, force = false) => {
    syncIdentity();
    return reader.read(token, force ? "force" : "join", force ? 0 : 2_000).then(snapshot => snapshot.view);
  }, [reader, syncIdentity]);

  const loadGroups = useCallback(async (force: boolean, maxAge: number) => {
    syncIdentity();
    const request = ++version.current;
    const saved = listSaved();
    const allowed = new Set(saved.map((s) => s.token));
    const direct = location.pathname.match(/^\/p\/([A-Za-z0-9_-]{16,64})(?:\/|$)/)?.[1];
    reader.retain(new Set(direct ? [...allowed, direct] : allowed));
    setGroups((previous) => previous?.filter((g) => allowed.has(g.saved.token)) ?? null);
    const results = await mapConcurrent(saved, 4, (s) =>
        request !== version.current ? Promise.resolve<Group>({ saved:s,view:null,state:"offline",unread:0 }) : reader.read(s.token, force ? "force" : "join", maxAge).then(
          ({ view }): Group =>
            view
              ? { saved: s, view, state: "ok", unread: Math.max(0, incomingCount(view) - getSeen(s.token)) }
              : { saved: s, view: null, state: "gone", unread: 0 },
          (): Group => ({ saved: s, view: null, state: "offline", unread: 0 }),
        ),
    );
    if (request !== version.current) return;
    setGroups(results);
    // Keep saved names in step with renames (exchange or your own name).
    for (const g of results) {
      if (g.view && (g.saved.name !== g.view.exchange.name || g.saved.me !== g.view.me.name)) {
        remember({ token: g.saved.token, name: g.view.exchange.name, me: g.view.me.name });
      }
    }
  }, [reader, syncIdentity]);

  const reload = useCallback(() => loadGroups(true, 0), [loadGroups]);
  // Tab entry reuses reads up to 30s old; the 30s background poll keeps data fresh,
  // so switching tabs does not refetch every exchange on each visit.
  const refresh = useCallback(() => loadGroups(false, 30_000), [loadGroups]);
  const invalidate = useCallback(() => { version.current++; reader.clear(); }, [reader]);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const off = onDeviceChange(() => void loadGroups(false, 0));
    const offAuth = subscribeToSession(() => void loadGroups(false, 0));
    const onOnline = () => { void loadGroups(false, 0); };
    window.addEventListener("online", onOnline);
    const id = setInterval(() => document.visibilityState === "visible" && navigator.onLine && loadGroups(false, 10_000), 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
      window.removeEventListener("online", onOnline);
      off();
      offAuth();
      invalidate();
    };
  }, [refresh, loadGroups, invalidate]);

  return <GroupsContext.Provider value={{ groups, reload, refresh, readExchange }}>{children}</GroupsContext.Provider>;
}

export const useGroups = () => useContext(GroupsContext);

/** The organizer's saved groups, fetched once per exchange they organize. */
export function useSavedGroups() {
  const { groups } = useGroups();
  const [fetched, setFetched] = useState<SavedGroup[] | null>(null);
  const [error, setError] = useState("");

  const tokens = (groups ?? [])
    .filter((g) => g.state === "ok" && g.view?.me.is_organizer)
    .map((g) => g.saved.token);
  // Null while the exchanges are still loading, so the section can show a loader.
  const key = groups === null ? null : tokens.slice().sort().join(",");

  // All state writes happen after an await, never synchronously in the effect.
  const fetchGroups = useCallback(async () => {
    if (key === null || !key) return;
    try {
      const lists = await Promise.all(tokens.map((t) => api.mySavedGroups(t).catch((): SavedGroup[] => [])));
      const byId = new Map<string, SavedGroup>();
      for (const list of lists) for (const g of list) if (!byId.has(g.id)) byId.set(g.id, g);
      setFetched(prioritizeSavedGroups([...byId.values()]));
      setError("");
    } catch (e) {
      setError((e as Error).message);
      setFetched([]);
    }
    // Tokens are derived from the exchange list; the joined key is the dep.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    // Deferred like GroupsProvider: the fetch runs after this render, not in it.
    const id = setTimeout(() => { void fetchGroups(); }, 0);
    return () => clearTimeout(id);
  }, [fetchGroups]);

  // Null while loading, [] when the organizer has no groups, the list otherwise.
  const savedGroups = groups === null || (key !== null && key !== "" && fetched === null) ? null : key === "" ? [] : fetched ?? [];
  return { savedGroups, error, reload: fetchGroups };
}
