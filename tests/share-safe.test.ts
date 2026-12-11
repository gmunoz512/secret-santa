import { describe, expect, it, vi } from "vitest";
import { copyInvite, inviteUrlOrNull, isForeignPrivateLink, isPrivateUrl, linkBelongsToAccount, mailtoInvite, shareInvite, smsInvite } from "../src/lib/shareSafe";

const TOKEN = "AbCdEfGhIjKlMnOpQrStUvWx";
const PRIVATE = [`https://santaclo.app/p/${TOKEN}`, `https://santaclo.app/p/${TOKEN}/match`, `/p/${TOKEN}/gifts`, `https://santaclo.app/ready/${TOKEN}`, `https://santaclo.app/p/${TOKEN}/wishlist?add=1`];
const INVITES = ["https://santaclo.app/join/u2sdmpnm", "https://santaclo.app/claim/qntadn8d", "https://santaclo.app/join/VAJSKPJ7/"];

describe("private links are never shareable", () => {
  it("recognises every private page", () => { for (const u of PRIVATE) expect(isPrivateUrl(u), u).toBe(true); });
  it("accepts only join and claim invites, with no query", () => {
    for (const u of INVITES) expect(inviteUrlOrNull(u), u).toBe(u);
    for (const u of [...PRIVATE, "not a url at all ::", null, undefined, "", "https://santaclo.app/join/null/x", "https://santaclo.app/join/", "https://santaclo.app/join/ab", `https://santaclo.app/join/u2sdmpnm?next=/p/${TOKEN}`, "https://santaclo.app/home"]) expect(inviteUrlOrNull(u), String(u)).toBeNull();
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
