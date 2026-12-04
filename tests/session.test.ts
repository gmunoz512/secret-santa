import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

class MemoryStorage {
  private m = new Map<string, string>();
  getItem(k: string) { return this.m.has(k) ? this.m.get(k)! : null; }
  setItem(k: string, v: string) { this.m.set(k, String(v)); }
  removeItem(k: string) { this.m.delete(k); }
}

const jwt = (email: string) => `x.${btoa(JSON.stringify({ email }))}.y`;
let calls: { url: string; body: Record<string, unknown> }[] = [];

function reply(status: number, body: unknown) {
  return Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));
}

beforeEach(() => {
  calls = [];
  const local = new MemoryStorage();
  const session = new MemoryStorage();
  vi.stubGlobal("localStorage", local);
  vi.stubGlobal("sessionStorage", session);
  vi.stubGlobal("window", { localStorage: local, sessionStorage: session, dispatchEvent: () => true, addEventListener() {}, removeEventListener() {} });
  vi.stubGlobal("location", new URL("https://santaclo.app/signin"));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

const load = () => import("../src/auth/session");

describe("password sign-in", () => {
  it("signs anyone in with email + password and keeps the session when Remember me is on", async () => {
    vi.stubGlobal("fetch", (url: string, init: RequestInit) => {
      calls.push({ url, body: JSON.parse(String(init.body)) });
      return reply(200, { access_token: jwt("pat@example.com"), refresh_token: "r", expires_in: 3600 });
    });
    const s = await load();
    await s.signInWithPassword(" Pat@Example.com ", "hunter22", true);
    expect(calls[0].url).toContain("/auth/v1/token?grant_type=password");
    expect(calls[0].body).toEqual({ email: "pat@example.com", password: "hunter22" });
    expect(calls).toHaveLength(1); // no admin_check: regular accounts are not refused
    expect(s.signedInEmail()).toBe("pat@example.com");
    expect(s.isRememberedSession()).toBe(true);
  });

  it("explains a wrong password without saying whether the email exists", async () => {
    vi.stubGlobal("fetch", () => reply(400, { error_code: "invalid_credentials", msg: "Invalid login credentials" }));
    const s = await load();
    await expect(s.signInWithPassword("a@b.co", "nope", false)).rejects.toThrow("That email and password don't match");
  });
});

describe("creating an account", () => {
  it("signs in straight away when Supabase returns a session", async () => {
    vi.stubGlobal("fetch", (url: string, init: RequestInit) => {
      calls.push({ url, body: JSON.parse(String(init.body)) });
      return reply(200, { access_token: jwt("new@example.com"), refresh_token: "r", expires_in: 3600 });
    });
    const s = await load();
    expect(await s.signUpWithPassword("new@example.com", "longenough", true)).toBe("signed-in");
    expect(calls[0].url).toContain("/auth/v1/signup?redirect_to=");
    expect(calls[0].body).toMatchObject({ email: "new@example.com", password: "longenough", code_challenge_method: "s256" });
    expect(s.signedInEmail()).toBe("new@example.com");
  });

  it("waits for the confirmation link when Confirm email is on", async () => {
    vi.stubGlobal("fetch", () => reply(200, { id: "u1", email: "new@example.com" }));
    const s = await load();
    expect(await s.signUpWithPassword("new@example.com", "longenough", true)).toBe("confirm");
    expect(s.signedInEmail()).toBeNull();
    expect(localStorage.getItem("santaclo:email-verifier")).toMatch(/^[0-9a-f]{64}$/);
    expect(s.isPasswordResetReturn()).toBe(false);
  });

  it("preserves a temporary session preference through email confirmation", async () => {
    vi.stubGlobal("fetch", () => reply(200, { id: "u1", email: "new@example.com" }));
    const s = await load();
    await s.signUpWithPassword("new@example.com", "longenough", false);
    expect(localStorage.getItem("santaclo:email-remember")).toBe("false");
  });

  it("marks a reset request so the return shows the new-password form", async () => {
    vi.stubGlobal("fetch", (url: string) => { calls.push({ url, body: {} }); return reply(200, {}); });
    const s = await load();
    await s.sendPasswordReset("a@b.co");
    expect(calls[0].url).toContain("/auth/v1/recover?redirect_to=");
    expect(s.isPasswordResetReturn()).toBe(true);
  });
});


describe("deferred email verification", () => {
  it("allows pending setup without a session, never stores a password, and clears it on sign-out", async () => {
    const s = await load();
    s.beginPendingEmail(" New@Example.com ", true);
    expect(s.pendingEmailSetup()).toEqual({ email: "new@example.com", remember: true });
    expect(s.signedInEmail()).toBeNull();
    expect(await s.accessToken()).toBeNull();
    expect(sessionStorage.getItem(s.SESSION_KEY)).toBeNull();
    expect(localStorage.getItem(s.SESSION_KEY)).toBeNull();
    s.signOut();
    expect(s.pendingEmailSetup()).toBeNull();
  });
  it("resends verification using a fresh PKCE challenge", async () => {
    vi.stubGlobal("fetch", (url: string, init: RequestInit) => { calls.push({ url, body: JSON.parse(String(init.body)) }); return reply(200, {}); });
    const s = await load();
    s.beginPendingEmail("new@example.com", false);
    await s.resendVerification("new@example.com", false);
    expect(calls[0].url).toContain("/auth/v1/resend?redirect_to=");
    expect(calls[0].body).toMatchObject({ type: "signup", email: "new@example.com", code_challenge_method: "s256" });
    expect(localStorage.getItem("santaclo:email-verifier")).toMatch(/^[0-9a-f]{64}$/);
    expect(s.signedInEmail()).toBeNull();
  });
  it("distinguishes unconfirmed email from wrong credentials", async () => {
    vi.stubGlobal("fetch", () => reply(400, { error_code: "email_not_confirmed", msg: "Email not confirmed" }));
    const s = await load();
    await expect(s.signInWithPassword("a@b.co", "password", false)).rejects.toBeInstanceOf(s.EmailUnconfirmedError);
    expect(s.signedInEmail()).toBeNull();
  });
  it("clears pending setup when real authentication succeeds", async () => {
    vi.stubGlobal("fetch", () => reply(200, { access_token: jwt("new@example.com"), refresh_token: "r", expires_in: 3600 }));
    const s = await load();
    s.beginPendingEmail("new@example.com", false);
    await s.signInWithPassword("new@example.com", "password", false);
    expect(s.signedInEmail()).toBe("new@example.com");
    expect(s.pendingEmailSetup()).toBeNull();
    expect(sessionStorage.getItem("santaclo:pending-email")).toBeNull();
  });
});

describe("session refresh reliability", () => {
  it("keeps an expired saved session after a transient error and retries on the next request", async () => {
    const s = await load();
    localStorage.setItem(s.SESSION_KEY, JSON.stringify({ access_token: jwt("a@example.com"), refresh_token: "r", expires_at: 0 }));
    const mock = vi.fn()
      .mockRejectedValueOnce(new Error("Offline"))
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: jwt("a@example.com"), refresh_token: "r2", expires_in: 3600 })));
    vi.stubGlobal("fetch", mock);
    await expect(s.accessToken()).resolves.toBeNull();
    expect(s.signedInEmail()).toBe("a@example.com");
    await expect(s.accessToken()).resolves.toBe(jwt("a@example.com"));
    expect(mock).toHaveBeenCalledTimes(2);
  });

  it("still discards a session when the server rejects its refresh credentials", async () => {
    const s = await load();
    sessionStorage.setItem(s.SESSION_KEY, JSON.stringify({ access_token: jwt("a@example.com"), refresh_token: "r", expires_at: 0 }));
    vi.stubGlobal("fetch", () => reply(400, { error_code: "refresh_token_not_found" }));
    await expect(s.accessToken()).resolves.toBeNull();
    expect(s.signedInEmail()).toBeNull();
  });
});
