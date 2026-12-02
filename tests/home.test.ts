import { describe, expect, it } from "vitest";
import { accountGreetingName, homeExchangeStatus, prioritizeHomeExchanges } from "../src/lib/home";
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
