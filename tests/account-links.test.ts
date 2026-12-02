import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SESSION_KEY } from "../src/auth/session";
import { clearAccountLinks, listSaved, migrateAccountLinks, remember, syncSavedAccount } from "../src/lib/saved";

class Store {
  private data = new Map<string, string>();
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) { this.data.set(k, v); }
  removeItem(k: string) { this.data.delete(k); }
}
const login = (email: string, persistent = false) => {
  const store = persistent ? localStorage : sessionStorage;
  store.setItem(SESSION_KEY, JSON.stringify({ access_token: "x." + btoa(JSON.stringify({email})) + ".y", refresh_token: "r", expires_at: Date.now() + 3600000 }));
};
const guest = {token:"guest",name:"Guest exchange",me:"Guest"};
const member = {token:"account",name:"Account exchange",me:"Member"};
beforeEach(() => {
  const local = new Store(); const session = new Store();
  vi.stubGlobal("localStorage",local); vi.stubGlobal("sessionStorage",session);
  vi.stubGlobal("window",{localStorage:local,sessionStorage:session,dispatchEvent:()=>true});
});
afterEach(() => vi.unstubAllGlobals());
describe("account link isolation", () => {
  it("imports links in temporary sessions without persisting private links", () => {
    login("a@example.com"); remember(guest); syncSavedAccount([guest,member,member]);
    expect(listSaved().map(x=>x.token).sort()).toEqual(["account","guest"]);
    remember({...member,name:"Renamed"});
    expect(listSaved().find(x=>x.token==="account")?.name).toBe("Renamed");
    expect(localStorage.getItem("santaclaude:exchanges")).not.toContain("account");
    sessionStorage.removeItem(SESSION_KEY); clearAccountLinks();
    expect(listSaved().map(x=>x.token)).toEqual(["guest"]);
  });
  it("hides imports from another signed-in email", () => {
    login("a@example.com",true); syncSavedAccount([member]);
    login("b@example.com"); expect(listSaved()).toEqual([]);
  });
  it("migrates legacy imported links without removing guest links", () => {
    localStorage.setItem("santaclaude:exchanges",JSON.stringify([{...guest,savedAt:1},{...member,savedAt:2}]));
    localStorage.setItem("santaclo:account-tokens",JSON.stringify(["account"]));
    migrateAccountLinks(); expect(listSaved().map(x=>x.token)).toEqual(["guest"]);
    expect(localStorage.getItem("santaclo:account-tokens")).toBeNull();
  });
});
