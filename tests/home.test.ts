import { describe, expect, it } from "vitest";
import { accountGreetingName, homeExchangeStatus, prioritizeHomeExchanges } from "../src/lib/home";
import { prioritizeSavedGroups, type SavedGroup } from "../src/lib/savedGroups";
import type { Group } from "../src/lib/groups";
import type { MyView } from "../src/lib/types";
const today = new Date(2026, 11, 10, 12);
const exchange = (date: string | null, status: "open" | "drawn" = "open"): MyView["exchange"] => ({name:"Christmas", budget:null, exchange_date:date, message:null, status, organizer_name:null});
function group(token: string, date: string | null, status: "open" | "drawn" = "open", unread = 0): Group {
  return {saved:{token,name:token,me:"Guest",savedAt:1},state:"ok",unread,view:{exchange:exchange(date,status), me:{id:token,name:"Member Name",email:"member@example.com",is_organizer:false,takes_part:true}, participants:[],my_wishlist:[],exclusions:[],giftee:null,santa:null}};
}
describe("home dashboard", () => {
  it("prioritizes upcoming exchanges and unread messages", () => {
    const rows = [group("old","2026-12-01","drawn"),group("soon","2026-12-12"),group("unread","2026-12-25","drawn",2),group("overdue","2026-12-03")];
    expect(prioritizeHomeExchanges(rows,today).map(g=>g.saved.token)).toEqual(["unread","soon","overdue","old"]);
    expect(rows[0].saved.token).toBe("old");
  });
  it("does not pretend an undrawn or elapsed exchange is complete", () => {
    expect(homeExchangeStatus(exchange("2026-12-09"),today)).toEqual({label:"Past date",tone:"waiting"});
    expect(homeExchangeStatus(exchange("2026-12-09","drawn"),today).label).toBe("Past exchange");
    expect(homeExchangeStatus(exchange("2026-12-10"),today).label).toBe("Active");
  });
  it("only personalizes the greeting from a matching membership", () => {
    const rows = [group("one",null)];
    expect(accountGreetingName(rows,"MEMBER@example.com")).toBe("Member");
    expect(accountGreetingName(rows,"other@example.com")).toBe("");
    expect(accountGreetingName(rows,null)).toBe("");
  });
});

describe("home saved groups", () => {
  const saved = (id: string, date: string | null, status: "open" | "drawn" = "drawn", created = "2025-01-01T00:00:00Z"): SavedGroup => ({
    id, token: id, name: id, budget: "$50", theme: "snow", occasion: "christmas", avoid_previous: true,
    last_exchange_id: "e", last_exchange_name: id, last_exchange_status: status, last_exchange_date: date,
    last_exchange_token: "t", member_count: 5, takes_part_count: 5, exclusion_count: 0,
    last_started_at: "2025-11-01T00:00:00Z", created_at: created,
  });
  it("puts a group with an open exchange first, then the most recently run", () => {
    const rows = [saved("old", "2024-12-25"), saved("open", "2026-12-25", "open"), saved("recent", "2025-12-25")];
    expect(prioritizeSavedGroups(rows).map((g) => g.id)).toEqual(["open", "recent", "old"]);
    expect(rows[0].id).toBe("old");
  });
  it("has no groups to order for an organizer with none", () => {
    expect(prioritizeSavedGroups([])).toEqual([]);
  });
});
