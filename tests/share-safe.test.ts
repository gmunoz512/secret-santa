import { describe, expect, it, vi } from "vitest";
import { copyInvite, inviteLink, inviteUrlOrNull, isRef, isForeignPrivateLink, isPrivateUrl, linkBelongsToAccount, mailtoInvite, shareInvite, smsInvite } from "../src/lib/shareSafe";

const TOKEN = "AbCdEfGhIjKlMnOpQrStUvWx";
const PRIVATE = [`https://santaclo.app/p/${TOKEN}`, `https://santaclo.app/p/${TOKEN}/match`, `/p/${TOKEN}/gifts`, `https://santaclo.app/ready/${TOKEN}`, `https://santaclo.app/p/${TOKEN}/wishlist?add=1`];
const INVITES = ["https://santaclo.app/join/u2sdmpnm", "https://santaclo.app/claim/qntadn8d", "https://santaclo.app/join/VAJSKPJ7/", "https://santaclo.app/join/u2sdmpnm?r=3fa9c01b7d"];

describe("private links are never shareable", () => {
  it("recognises every private page", () => { for (const u of PRIVATE) expect(isPrivateUrl(u), u).toBe(true); });
  it("accepts only join and claim invites, with no query", () => {
    for (const u of INVITES) expect(inviteUrlOrNull(u), u).toBe(u);
    for (const u of [...PRIVATE, "not a url at all ::", null, undefined, "", "https://santaclo.app/join/null/x", "https://santaclo.app/join/", "https://santaclo.app/join/ab", `https://santaclo.app/join/u2sdmpnm?next=/p/${TOKEN}`, "https://santaclo.app/home", "https://santaclo.app/join/u2sdmpnm?r=x", `https://santaclo.app/join/u2sdmpnm?r=${TOKEN}`, "https://santaclo.app/join/u2sdmpnm?r=3fa9c01b7d&t=1", "https://santaclo.app/join/u2sdmpnm?token=3fa9c01b7d", "https://santaclo.app/join/u2sdmpnm#/p/abc", "https://santaclo.app/claim/qntadn8d?r=3fa9c01b7d"]) expect(inviteUrlOrNull(u), String(u)).toBeNull();
  });
  it("the share sheet gets an invite and refuses a private link, even when the sheet is available", async () => {
    const share = vi.fn(async () => undefined);
    expect(await shareInvite({ url: INVITES[0] }, { share })).toBe("shared");
    for (const u of PRIVATE) expect(await shareInvite({ url: u }, { share }), u).toBe("refused");
    expect(share).toHaveBeenCalledTimes(1);
    expect(share.mock.calls[0]).toEqual([{ url: INVITES[0] }]);
  });
  it("reports dismissed and unavailable share sheets", async () => {
    expect(await shareInvite({ url: INVITES[0] }, { share: async () => { throw new Error("AbortError"); } })).toBe("dismissed");
    expect(await shareInvite({ url: INVITES[0] }, { share: undefined })).toBe("unavailable");
  });
  it("copy writes an invite and refuses a private link", async () => {
    const write = vi.fn(async () => undefined);
    expect(await copyInvite(INVITES[0], { write })).toBe("copied");
    for (const u of PRIVATE) expect(await copyInvite(u, { write }), u).toBe("refused");
    expect(write).toHaveBeenCalledTimes(1);
    expect(await copyInvite(INVITES[0], { write: async () => { throw new Error("blocked"); } })).toBe("failed");
  });
  it("email and text bodies carry only the invite", () => {
    expect(decodeURIComponent(mailtoInvite(INVITES[0], "s", "b")!)).toContain(INVITES[0]);
    expect(decodeURIComponent(smsInvite(INVITES[0], "t")!)).toContain(INVITES[0]);
    for (const u of PRIVATE) { expect(mailtoInvite(u, "s", "b")).toBeNull(); expect(smsInvite(u, "t")).toBeNull(); }
  });
});

describe("a private link opened on a device signed in as someone else", () => {
  const me = { email: null, contact: "Member@Example.com" };
  it("matches the owner's account by email or contact, ignoring case", () => {
    expect(linkBelongsToAccount("member@example.com", me)).toBe(true);
    expect(linkBelongsToAccount("german@example.com", me)).toBe(false);
    expect(linkBelongsToAccount(null, me)).toBe(false);
  });
  it("is flagged only when signed in, not already remembered, not overridden, and not the owner", () => {
    const base = { signedInEmail: "german@example.com", knownOnDevice: false, overridden: false, me };
    expect(isForeignPrivateLink(base)).toBe(true);
    expect(isForeignPrivateLink({ ...base, signedInEmail: null })).toBe(false);
    expect(isForeignPrivateLink({ ...base, knownOnDevice: true })).toBe(false);
    expect(isForeignPrivateLink({ ...base, overridden: true })).toBe(false);
    expect(isForeignPrivateLink({ ...base, signedInEmail: "MEMBER@example.com" })).toBe(false);
  });
});

describe("one invite link per member: /join/<code>?r=<ref>", () => {
  it("builds the link from the code and the sharer's ref only", () => {
    expect(inviteLink("https://santaclo.app", "u2sdmpnm", "3fa9c01b7d")).toBe("https://santaclo.app/join/u2sdmpnm?r=3fa9c01b7d");
    expect(inviteLink("https://santaclo.app", "u2sdmpnm", null)).toBe("https://santaclo.app/join/u2sdmpnm");
    expect(inviteLink("https://santaclo.app", null, "3fa9c01b7d")).toBeNull();
    expect(inviteLink("https://santaclo.app", "../p/x", "3fa9c01b7d")).toBeNull();
  });
  it("never lets a private token pass as a ref", () => {
    expect(isRef("3fa9c01b7d")).toBe(true);
    expect(isRef(TOKEN)).toBe(false); // 24-char private token
    expect(isRef("a b")).toBe(false);
    expect(inviteLink("https://santaclo.app", "u2sdmpnm", TOKEN)).toBe("https://santaclo.app/join/u2sdmpnm");
  });
  it("the share sheet and clipboard accept the referral invite", async () => {
    const share = vi.fn(async () => undefined), write = vi.fn(async () => undefined);
    expect(await shareInvite({ url: INVITES[3] }, { share })).toBe("shared");
    expect(await copyInvite(INVITES[3], { write })).toBe("copied");
  });
});
