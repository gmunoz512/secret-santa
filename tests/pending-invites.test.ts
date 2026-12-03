import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearPendingInvites, forgetPendingInvite, listPendingInvites, rememberPendingInvite, refreshPendingInviteCover } from "../src/lib/pendingInvites";
function storage() { const values = new Map<string,string>(); return { getItem: (key:string) => values.get(key) ?? null, setItem: (key:string,value:string) => { values.set(key,value); }, removeItem: (key:string) => { values.delete(key); } }; }
beforeEach(() => { vi.stubGlobal("sessionStorage",storage()); clearPendingInvites(); });
afterEach(() => { clearPendingInvites(); vi.unstubAllGlobals(); });
describe("pending general invites", () => {
  it("opening is not confirming; confirmation survives reopening", () => {
    rememberPendingInvite("abcd2345","Christmas");
    expect(listPendingInvites()).toEqual([{code:"abcd2345",name:"Christmas"}]);
    rememberPendingInvite("abcd2345","Christmas",true);
    rememberPendingInvite("abcd2345","Christmas");
    expect(listPendingInvites()).toEqual([{code:"abcd2345",name:"Christmas",confirmed:true}]);
  });
  it("preserves the chosen cover when confirmation or reopening changes the card", () => {
    rememberPendingInvite("abcd2345","Christmas",false,"lights");
    rememberPendingInvite("abcd2345","Christmas",true);
    expect(listPendingInvites()).toEqual([{code:"abcd2345",name:"Christmas",confirmed:true,theme:"lights"}]);
    refreshPendingInviteCover("abcd2345","Christmas","snow");
    expect(listPendingInvites()).toEqual([{code:"abcd2345",name:"Christmas",confirmed:true,theme:"snow"}]);
  });
  it("hydrates old cards without resurrecting dismissed cards", () => {
    rememberPendingInvite("abcd2345","Christmas",true);
    refreshPendingInviteCover("abcd2345","Updated Christmas","lights");
    expect(listPendingInvites()).toEqual([{code:"abcd2345",name:"Updated Christmas",confirmed:true,theme:"lights"}]);
    forgetPendingInvite("abcd2345");
    refreshPendingInviteCover("abcd2345","Christmas","snow");
    expect(listPendingInvites()).toEqual([]);
  });
  it("is scoped to the tab and rejects private URLs", () => {
    rememberPendingInvite("abcd2345","Christmas");
    rememberPendingInvite("/p/private-token","Private");
    expect(listPendingInvites()).toHaveLength(1);
    vi.stubGlobal("sessionStorage",storage());
    expect(listPendingInvites()).toEqual([]);
  });
  it("can dismiss without deleting other invitations", () => {
    rememberPendingInvite("abcd2345","Christmas");
    rememberPendingInvite("wxyz6789","Office");
    forgetPendingInvite("abcd2345");
    expect(listPendingInvites()).toEqual([{code:"wxyz6789",name:"Office"}]);
  });
});
