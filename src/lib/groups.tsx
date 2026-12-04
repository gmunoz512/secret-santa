import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { api } from "./api";
import { subscribeToSession } from "../auth/session";
import { getSeen, listSaved, onDeviceChange, remember, type Saved } from "./saved";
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

type Ctx = { groups: Group[] | null; reload: () => Promise<void> };
const GroupsContext = createContext<Ctx>({ groups: null, reload: async () => {} });

/** Loads every exchange saved on this device, once, for the whole app. */
export function GroupsProvider({ children }: { children: ReactNode }) {
  const [groups, setGroups] = useState<Group[] | null>(null);

  const version = useRef(0);
  const reload = useCallback(async () => {
    const request = ++version.current;
    const saved = listSaved();
    const allowed = new Set(saved.map((s) => s.token));
    setGroups((previous) => previous?.filter((g) => allowed.has(g.saved.token)) ?? null);
    const results = await Promise.all(
      saved.map((s) =>
        api.view(s.token).then(
          (view): Group =>
            view
              ? { saved: s, view, state: "ok", unread: Math.max(0, incomingCount(view) - getSeen(s.token)) }
              : { saved: s, view: null, state: "gone", unread: 0 },
          (): Group => ({ saved: s, view: null, state: "offline", unread: 0 }),
        ),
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
  }, []);

  const invalidate = useCallback(() => { version.current++; }, []);

  useEffect(() => {
    const first = setTimeout(reload, 0);
    const off = onDeviceChange(() => void reload());
    const offAuth = subscribeToSession(() => void reload());
    const id = setInterval(() => document.visibilityState === "visible" && reload(), 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
      off();
      offAuth();
      invalidate();
    };
  }, [reload, invalidate]);

  return <GroupsContext.Provider value={{ groups, reload }}>{children}</GroupsContext.Provider>;
}

export const useGroups = () => useContext(GroupsContext);
