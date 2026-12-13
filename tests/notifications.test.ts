import { describe, expect, it } from "vitest";
import { buildNotifications, relativeTimeLabel } from "../src/lib/notifications.ts";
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

function group(overrides: Partial<NonNullable<Group["view"]>["exchange"]> = {}, unread = 0): Group {
  return {
    saved: { token: "abcdefghijklmnop", name: "Gift Exchange 2026", me: "Germ", savedAt: 0 },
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
    // Countdown entered the seven-day window on Dec 12.
    expect(relativeTimeLabel(items[1].at, now)).toBe("Yesterday");
    expect(relativeTimeLabel(items[2].at, now)).toMatch(/Dec 2/);
    expect(items.every((i) => i.unread)).toBe(true);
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
