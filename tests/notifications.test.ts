import { describe, expect, it, vi } from "vitest";
import { buildNotifications, dismissNotification, notificationDismissedIds, relativeTimeLabel } from "../src/lib/notifications.ts";
import type { Group } from "../src/lib/groups.tsx";

const now = new Date(2026, 11, 13, 12, 21);

describe("relativeTimeLabel", () => {
  it("labels minutes and hours on the same day", () => {
    expect(relativeTimeLabel(now.getTime() - 30_000, now)).toBe("Just now");
    expect(relativeTimeLabel(now.getTime() - 5 * 60_000, now)).toBe("5m ago");
    expect(relativeTimeLabel(now.getTime() - 59 * 60_000, now)).toBe("59m ago");
    expect(relativeTimeLabel(now.getTime() - 3 * 3_600_000, now)).toBe("3h ago");
    expect(relativeTimeLabel(now.getTime() - 23 * 3_600_000, now)).toBe("23h ago");
  });

  it("labels yesterday, days, then a date", () => {
    expect(relativeTimeLabel(new Date(2026, 11, 12, 9, 0).getTime(), now)).toBe("Yesterday");
    expect(relativeTimeLabel(new Date(2026, 11, 7, 9, 0).getTime(), now)).toBe("6d ago");
    expect(relativeTimeLabel(new Date(2026, 11, 2, 9, 0).getTime(), now)).toMatch(/Dec 2/);
    expect(relativeTimeLabel(new Date(2025, 11, 2, 9, 0).getTime(), now)).toMatch(/2025/);
  });
});

function group(overrides: Partial<NonNullable<Group["view"]>["exchange"]> = {}, unread = 0, token = "abcdefghijklmnop"): Group {
  return {
    saved: { token, name: "Gift Exchange 2026", me: "Germ", savedAt: 0 },
    state: "ok",
    unread,
    view: {
      exchange: {
        name: "Gift Exchange 2026", budget: "$50", exchange_date: "2026-12-19", message: null,
        status: "drawn", drawn_at: new Date(2026, 11, 2, 20, 0).toISOString(), organizer_name: "Germ",
        ...overrides,
      },
      me: { id: "me", name: "Germ", email: null, is_organizer: true, takes_part: true },
      participants: [],
      my_wishlist: [],
      exclusions: null,
      giftee: {
        name: "Someone", wishlist: [],
        thread: [{ id: "m1", mine: false, body: "hi", created_at: new Date(2026, 11, 13, 9, 21).toISOString() }],
      },
      santa: { thread: [] },
    },
  } as Group;
}

describe("buildNotifications", () => {
  it("timestamps each item from its source event, newest first", () => {
    const items = buildNotifications([group({}, 1)], new Set(), now, () => 0);
    expect(items.map((i) => i.body)).toEqual(["1 new message", "Exchange in 6 days", "Your match is ready"]);
    expect(relativeTimeLabel(items[0].at, now)).toBe("3h ago");
    // Today's countdown reminder started at local midnight.
    expect(relativeTimeLabel(items[1].at, now)).toBe("12h ago");
    expect(relativeTimeLabel(items[2].at, now)).toMatch(/Dec 2/);
    // Message lands on the giftee thread it came from; an existing giftee
    // thread means the match was already revealed, so it is not unread.
    expect(items[0].href).toContain("/chat?tab=giftee");
    expect(items[0].unread).toBe(true);
    expect(items[1].unread).toBe(true);
    expect(items[2].unread).toBe(false);
  });

  it("read ids clear unread without dropping the item", () => {
    const first = buildNotifications([group()], new Set(), now, () => 0);
    const match = first.find((i) => i.icon === "gift")!;
    const second = buildNotifications([group()], new Set([match.id]), now, () => 0);
    expect(second.find((i) => i.id === match.id)?.unread).toBe(false);
    expect(second).toHaveLength(first.length);
  });

  it("an undated match uses the persisted first-seen time, not now", () => {
    const firstSeenAt = new Date(2026, 11, 2, 20, 0).getTime();
    const items = buildNotifications([group({ drawn_at: null })], new Set(), now, () => firstSeenAt);
    expect(items.find((i) => i.icon === "gift")?.at).toBe(firstSeenAt);
  });
});

describe("dismissed notifications", () => {
  it("persists dismissal and removes only that exact event", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    });
    const first = buildNotifications([group({}, 1)], new Set(), now, () => 0);
    const match = first.find((i) => i.icon === "gift")!;
    dismissNotification(match.id, now.getTime());
    expect(notificationDismissedIds()).toEqual(new Set([match.id]));
    const afterReload = buildNotifications([group({}, 1)], new Set(), now, () => 0, notificationDismissedIds());
    expect(afterReload.some((i) => i.id === match.id)).toBe(false);
    expect(afterReload).toHaveLength(first.length - 1);
    vi.unstubAllGlobals();
  });

  it("a new message and the next countdown day are new notifications", () => {
    const first = buildNotifications([group({}, 1)], new Set(), now, () => 0);
    const dismissed = new Set(first.map((i) => i.id));
    const tomorrow = new Date(2026, 11, 14, 12, 21);
    const nextGroup = group({}, 2);
    nextGroup.view!.giftee!.thread.push({
      id: "m2", mine: false, body: "again", created_at: new Date(2026, 11, 14, 11, 0).toISOString(),
    });
    const next = buildNotifications([nextGroup], new Set(), tomorrow, () => 0, dismissed);
    expect(next.map((i) => i.body)).toEqual(["2 new messages", "Exchange in 5 days"]);
    expect(next.every((i) => i.unread)).toBe(true);
  });
});

describe("stable notification identity", () => {
  it("read and dismissed survive a rotated private link (guest to signed-in)", () => {
    const first = buildNotifications([group({}, 1)], new Set(), now, () => 0);
    const read = new Set(first.map((i) => i.id));
    const dismissed = new Set(first.map((i) => i.id));
    // Same participant, different token: same ids, nothing pops back up.
    const rotated = buildNotifications([group({}, 1, "zzzzzzzzzzzzzzzz")], read, now, () => 0);
    expect(rotated.map((i) => i.id)).toEqual(first.map((i) => i.id));
    expect(rotated.every((i) => !i.unread)).toBe(true);
    expect(buildNotifications([group({}, 1, "zzzzzzzzzzzzzzzz")], new Set(), now, () => 0, dismissed)).toEqual([]);
  });

  it("honors ids stored under the old link fingerprint", async () => {
    const { deviceKey } = await import("../src/lib/saved.ts");
    const legacy = deviceKey("abcdefghijklmnop");
    const drawn = new Date(2026, 11, 2, 20, 0).toISOString();
    const legacyIds = new Set([
      `${legacy}:match:${drawn}`,
      `${legacy}:upcoming:2026-12-19:6`,
      `${legacy}:messages:${new Date(2026, 11, 13, 9, 21).getTime()}:1`,
    ]);
    const items = buildNotifications([group({}, 1)], legacyIds, now, () => 0);
    expect(items.every((i) => !i.unread)).toBe(true);
    expect(buildNotifications([group({}, 1)], new Set(), now, () => 0, legacyIds)).toEqual([]);
  });

  it("the same draw instant in another string format is the same notification", () => {
    const a = buildNotifications([group({ drawn_at: "2026-12-02T20:00:00.000Z" })], new Set(), now, () => 0);
    const b = buildNotifications([group({ drawn_at: "2026-12-02T15:00:00-05:00" })], new Set(), now, () => 0);
    expect(b.find((i) => i.icon === "gift")?.id).toBe(a.find((i) => i.icon === "gift")?.id);
  });

  it("a changing unread count does not resurrect a dismissed message notification", () => {
    const first = buildNotifications([group({}, 1)], new Set(), now, () => 0);
    const dismissed = new Set(first.map((i) => i.id));
    const next = buildNotifications([group({}, 3)], new Set(), now, () => 0, dismissed);
    expect(next).toEqual([]);
  });
});
