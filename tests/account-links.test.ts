import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SESSION_KEY } from "../src/auth/session";
import { clearAccountLinks, clearGuestLinks, forget, restoreRemoved, listSaved, migrateAccountLinks, remember, syncSavedAccount, getSeen, setSeen, markRevealed, isRevealed } from "../src/lib/saved";

class Store {
  private data = new Map<string, string>();
  get length() { return this.data.size; }
  key(i: number) { return [...this.data.keys()][i] ?? null; }
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) { this.data.set(k, v); }
  removeItem(k: string) { this.data.delete(k); }
}
const login = (email: string, persistent = false, owner = `account:${email}`) => {
  const store = persistent ? localStorage : sessionStorage;
  store.setItem(SESSION_KEY, JSON.stringify({ access_token: "x." + btoa(JSON.stringify({email,sub:owner})) + ".y", refresh_token: "r", expires_at: Date.now() + 3600000 }));
};
const guest = {token:"guest",name:"Guest exchange",me:"Guest"};
const member = {token:"account",name:"Account exchange",me:"Member"};
beforeEach(() => {
  const local = new Store(); const session = new Store();
  vi.stubGlobal("localStorage",local); vi.stubGlobal("sessionStorage",session);
  vi.stubGlobal("window",{localStorage:local,sessionStorage:session,dispatchEvent:()=>true});
  vi.stubGlobal("fetch", vi.fn(async () => new Response("false", { status: 200 })));
  clearGuestLinks();
});
afterEach(() => vi.unstubAllGlobals());
describe("account link isolation", () => {
  it("imports links in temporary sessions without persisting private links", async () => {
    login("a@example.com"); remember(guest); await syncSavedAccount([guest,member,member]);
    expect(listSaved().map(x=>x.token).sort()).toEqual(["account","guest"]);
    remember({...member,name:"Renamed"});
    expect(listSaved().find(x=>x.token==="account")?.name).toBe("Renamed");
    expect(localStorage.getItem("santaclaude:exchanges")).toBeNull();
    sessionStorage.removeItem(SESSION_KEY); clearAccountLinks();
    expect(listSaved().map(x=>x.token)).toEqual(["guest"]); // explicit guest access remains until the public entry/sign-out boundary
    clearGuestLinks(); expect(listSaved()).toEqual([]);
  });
  it("hides imports from another signed-in email", async () => {
    login("a@example.com",true); await syncSavedAccount([member]);
    login("b@example.com"); expect(listSaved()).toEqual([]);
  });
  it("rejects cached links after account identity changes even when email matches", async () => {
    login("a@example.com",false,"first-owner");
    await syncSavedAccount([member]);
    expect(listSaved().map(x=>x.token)).toEqual(["account"]);
    login("a@example.com",false,"second-owner");
    expect(listSaved()).toEqual([]);
  });
  it("removes all legacy cached bearer links rather than reopening them", () => {
    localStorage.setItem("santaclaude:exchanges",JSON.stringify([{...guest,savedAt:1},{...member,savedAt:2}]));
    localStorage.setItem("santaclo:account-tokens",JSON.stringify(["account"]));
    localStorage.setItem("santaclaude:seen",JSON.stringify({account:1}));
    localStorage.setItem("santaclaude:revealed:guest","1");
    expect(listSaved()).toEqual([]);
    migrateAccountLinks(); expect(listSaved()).toEqual([]);
    expect(localStorage.getItem("santaclaude:exchanges")).toBeNull();
    expect(localStorage.getItem("santaclaude:seen")).toBeNull();
    expect(localStorage.getItem("santaclaude:revealed:guest")).toBeNull();
    expect(localStorage.getItem("santaclo:account-tokens")).toBeNull();
  });
});

it("clears guest link, read and reveal state at the public entry boundary, while verified account links remain", async () => {
  remember(guest); setSeen(guest.token, 2); markRevealed(guest.token);
  login("a@example.com"); await syncSavedAccount([guest, member]);
  clearGuestLinks();
  expect(getSeen(guest.token)).toBe(0); expect(isRevealed(guest.token)).toBe(false);
  expect(listSaved().map(x=>x.token).sort()).toEqual(["account","guest"]);
  sessionStorage.removeItem(SESSION_KEY); clearAccountLinks();
  expect(listSaved()).toEqual([]);
});

it("keeps a removed account exchange hidden across account refreshes, without saving its private link", async () => {
  login("a@example.com", true);
  await syncSavedAccount([member, guest]);
  await forget(member.token);
  expect(listSaved().map(x => x.token)).toEqual([guest.token]);
  clearAccountLinks();
  await syncSavedAccount([member, guest]);
  expect(listSaved().map(x => x.token)).toEqual([guest.token]);
  const keys = Array.from({length: localStorage.length}, (_, i) => localStorage.key(i)!);
  const hidden = keys.filter(k => k.startsWith("santaclo:hidden-device-exchange:"));
  expect(hidden).toHaveLength(1);
  expect(hidden[0]).toMatch(/^santaclo:hidden-device-exchange:[a-f0-9]{64}$/);
  expect(localStorage.getItem(hidden[0])).toBe("1");
  login("b@example.com");
  await syncSavedAccount([member]);
  expect(listSaved().map(x => x.token)).toContain(member.token);
  sessionStorage.removeItem(SESSION_KEY);
  await syncSavedAccount([member, guest]);
  expect(listSaved().map(x => x.token)).toEqual([guest.token]);
  await restoreRemoved(member.token);
  await syncSavedAccount([member, guest]);
  expect(listSaved().map(x => x.token).sort()).toEqual([member.token, guest.token].sort());
});

it("uses authenticated account removal and restoration for linked exchanges", async () => {
  login("a@example.com", true);
  await syncSavedAccount([member, guest]);
  const rpc = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => new Response("true", { status: 200 }));
  vi.stubGlobal("fetch", rpc);
  expect(await forget(member.token)).toBe(true);
  expect(listSaved().map(x => x.token)).toEqual([guest.token]);
  expect(JSON.parse(rpc.mock.calls[0][1].body as string)).toEqual({p_token:member.token,p_hidden:true});
  expect(Array.from({length: localStorage.length}, (_, i) => localStorage.key(i)).some(k => k?.startsWith("santaclo:hidden-device-exchange:"))).toBe(false);
  clearAccountLinks();
  await syncSavedAccount([guest]);
  expect(listSaved().map(x => x.token)).toEqual([guest.token]);
  await restoreRemoved(member.token);
  expect(JSON.parse(rpc.mock.calls[1][1].body as string)).toEqual({p_token:member.token,p_hidden:false});
  await syncSavedAccount([member,guest]);
  expect(listSaved().map(x => x.token).sort()).toEqual([member.token,guest.token].sort());
});
it("does not pretend an account removal succeeded when its server call fails", async () => {
  login("a@example.com");
  await syncSavedAccount([member]);
  vi.stubGlobal("fetch", vi.fn(async () => new Response('{"message":"offline"}', { status: 503 })));
  await expect(forget(member.token)).rejects.toThrow("offline");
  expect(listSaved().map(x=>x.token)).toEqual([member.token]);
});
