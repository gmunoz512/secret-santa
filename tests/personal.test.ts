import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SESSION_KEY } from "../src/auth/session";
import { clearTemporaryPersonal, personalItems, savePersonal, deletePersonal, wishSignature } from "../src/lib/personal";
import { upcomingLabel, organizerProgress, prepKey } from "../src/lib/engagement";
import { reuseExchangeDraft } from "../src/lib/wizard";
import type { MyView } from "../src/lib/types";
class Store {
  private data = new Map<string,string>();
  get length() { return this.data.size; }
  key(i: number) { return [...this.data.keys()][i] ?? null; }
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string,v: string) { this.data.set(k,v); }
  removeItem(k: string) { this.data.delete(k); }
}
beforeEach(() => {
  const local = new Store(), session = new Store();
  vi.stubGlobal("localStorage",local); vi.stubGlobal("sessionStorage",session);
  vi.stubGlobal("window",{localStorage:local,sessionStorage:session,dispatchEvent:()=>true});
});
afterEach(() => vi.unstubAllGlobals());
const login = (email: string, persistent = false) => {
  const store = persistent ? localStorage : sessionStorage;
  store.setItem(SESSION_KEY, JSON.stringify({access_token:"x."+btoa(JSON.stringify({email}))+".y",refresh_token:"r",expires_at:Date.now()+3600000}));
};
const draft = {title:"Scarf",url:"",price:"$30",notes:"Blue"};
describe("personal wishlist", () => {
  it("separates guest and remembered account lists and clears temporary lists", () => {
    savePersonal(draft); expect(personalItems()).toHaveLength(1);
    login("a@example.com", true); expect(personalItems()).toHaveLength(0);
    savePersonal({...draft,title:"Book"});
    login("b@example.com"); expect(personalItems()).toHaveLength(0);
    savePersonal({...draft,title:"Hat"});
    clearTemporaryPersonal(); expect(personalItems()).toHaveLength(0);
    sessionStorage.removeItem(SESSION_KEY); expect(personalItems()[0].title).toBe("Book");
    localStorage.removeItem(SESSION_KEY); expect(personalItems()[0].title).toBe("Scarf");
  });
  it("rejects duplicates, unsafe links and edits to missing items", () => {
    savePersonal(draft);
    expect(() => savePersonal({...draft,title:" scarf "})).toThrow();
    expect(() => savePersonal({...draft,url:"javascript:alert(1)"})).toThrow();
    expect(() => savePersonal({...draft,id:"missing"})).toThrow();
    expect(wishSignature({title:"Another",url:"https://example.com"})).toBe("url:https://example.com/");
    deletePersonal(personalItems()[0].id); expect(personalItems()).toEqual([]);
  });
});
const view: MyView = {exchange:{name:"Christmas 2025",budget:"$50",exchange_date:"2025-12-25",message:"Hello",status:"drawn",drawn_at:"2025-12-01T00:00:00Z",organizer_name:"Test"},me:{id:"test",name:"Test",email:null,is_organizer:true,takes_part:true},participants:[{id:"test",name:"Test",is_organizer:true,takes_part:true,wish_count:1},{id:"pending",name:"Pending",is_organizer:false,takes_part:true,wish_count:0,pending:true}],my_wishlist:[],exclusions:[],giftee:{name:"Other",wishlist:[],thread:[]},santa:null};
describe("engagement", () => {
  it("shows date-relative reminders and counts joined participants", () => {
    expect(upcomingLabel("2026-12-25",new Date(2026,11,24))).toBe("Exchange tomorrow");
    expect(upcomingLabel("2026-12-23",new Date(2026,11,24))).toBeNull();
    expect(organizerProgress(view)).toEqual({total:2,joined:1,wishlists:1});
  });
  it("starts a fresh checklist on a redraw and copies only exchange settings", () => {
    expect(prepKey(view)).not.toEqual(prepKey({...view,exchange:{...view.exchange,drawn_at:"2025-12-02T00:00:00Z"}}));
    const copy = reuseExchangeDraft(view,new Date(2026,11,1));
    expect(copy.name).toBe("Christmas 2026");
    expect(copy.token).toBeNull(); expect(copy.inviteCode).toBeNull(); expect(copy.contact.text).toBe("");
    expect(copy.drawMode).toBe("now");
  });
});
