// Static guard checks that run in `npm run verify` (and so block CI and every
// Vercel build). They protect the rules in CONTRACT.md that tests can't see.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const failures = [];
const fail = (msg) => failures.push(msg);

// 1. Database: private tables, RLS everywhere, locked-down functions.
const migDir = "supabase/migrations";
const sql = readdirSync(migDir)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((f) => readFileSync(join(migDir, f), "utf8"))
  .join("\n");

const tables = [...sql.matchAll(/create table\s+([a-z_]+)\.([a-z_]+)/gi)];
for (const [, schema, table] of tables) {
  if (schema !== "app") fail(`Table ${schema}.${table} must live in the private "app" schema.`);
  if (!new RegExp(`alter table ${schema}\\.${table} enable row level security`, "i").test(sql)) {
    fail(`Table ${schema}.${table} is missing "enable row level security".`);
  }
}
for (const m of sql.matchAll(/create (?:or replace )?function\s+([a-z_.]+)\([\s\S]*?\$\$;/gi)) {
  const def = m[0];
  if (/security definer/i.test(def) && !/set search_path = ''/i.test(def)) {
    fail(`Function ${m[1]} is SECURITY DEFINER without "set search_path = ''".`);
  }
}
if (/grant[^;]+on[^;]+(schema|table)[^;]+app[^;]+to\s+(anon|authenticated|public)/i.test(sql)) {
  fail(`Never grant the "app" schema or its tables to anon/authenticated/public.`);
}
if (/grant execute on function[^;]*(draw_inputs|save_draw|due_draws|set_draw_error|claim_deliveries|finish_delivery)[^;]*to[^;]*(anon|authenticated|public)/i.test(sql)) {
  fail(`Draw, cron and delivery-queue RPCs (draw_inputs*, save_draw*, due_draws, set_draw_error, claim_deliveries, finish_delivery) must only be executable by service_role.`);
}
if (!/drop table if exists app\.account_links/i.test(sql)) {
  fail(`No accounts: app.account_links must stay dropped (see CONTRACT.md).`);
}

// 2. Client code: no secret keys, no direct table access.
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)],
  );
for (const file of walk("src")) {
  const text = readFileSync(file, "utf8");
  if (/service_role|sb_secret_|SERVICE_ROLE/i.test(text)) fail(`${file} references a secret/service key.`);
  if (/\/rest\/v1\/(?!rpc\/)/.test(text)) fail(`${file} reads tables directly; use an RPC in src/lib/api.ts.`);
  if (/dangerouslySetInnerHTML/.test(text)) fail(`${file} uses dangerouslySetInnerHTML.`);
  // Sharing: only src/lib/shareSafe.ts may open the share sheet or build mailto:/sms: links, so a private /p/<token> link can never be shared.
  if (!file.replaceAll("\\", "/").endsWith("src/lib/shareSafe.ts")) {
    if (/navigator\.share\s*\(/.test(text)) fail(`${file} calls navigator.share directly; use shareInvite() from src/lib/shareSafe.ts.`);
    if (/\$\{\s*(?:window\.)?location\.origin\s*\}\s*(?:\/p\/|\/ready\/|\$\{\s*base\s*\})/.test(text)) fail(`${file} builds an absolute private /p/ URL; private links are never copied, shared or displayed.`);
    if (/(?:copyText|writeText|shareInvite|copyInvite)\([^)]*(?:\/p\/|\/ready\/|\btoken\b)/.test(text)) fail(`${file} copies or shares a /p/ URL or a token; only /join/<code>?r=<ref> invites may be copied or shared.`);
    if (/[`"']\s*(mailto|sms):/.test(text)) fail(`${file} builds a mailto:/sms: link directly; use mailtoInvite()/smsInvite() from src/lib/shareSafe.ts.`);
  }
  // The one exception: the admin-only gift admin (src/admin/) signs German in with a magic link.
  if (/link_account|account_links/.test(text) || (/\/auth\/v1/.test(text) && !file.startsWith(join("src", "admin")) && !file.startsWith(join("src", "auth")))) {
    fail(`${file} uses accounts/auth; Supabase Auth calls belong in src/auth/ (CONTRACT.md).`);
  }
}

// 3. No dead links: every static in-app href must be a route in src/App.tsx.
const app = readFileSync("src/App.tsx", "utf8");
const hrefs = new Set();
for (const file of walk("src")) {
  const text = readFileSync(file, "utf8");
  for (const m of text.matchAll(/href(?:=|:\s*)["'](\/[a-z-]*)["'#]/g)) hrefs.add(m[1]);
}
for (const href of hrefs) {
  if (!app.includes(`path === "${href}"`)) fail(`Link to ${href} has no route in src/App.tsx.`);
}

// 3b. Messaging: provider keys are server-only, and sending goes through the tested adapter.
for (const file of walk("src")) {
  const text = readFileSync(file, "utf8");
  if (/RESEND_API_KEY|TWILIO_AUTH_TOKEN|TWILIO_ACCOUNT_SID|api\.resend\.com|api\.twilio\.com/.test(text)) {
    fail(`${file} references an email/SMS provider key or API; sending is server-only (supabase/functions/notify).`);
  }
}
const notifyFn = readFileSync("supabase/functions/notify/index.ts", "utf8");
if (!notifyFn.includes('from "../_shared/notify.ts"')) fail("The notify edge function must send through ../_shared/notify.ts (tested).");
const notifyShared = readFileSync("supabase/functions/_shared/notify.ts", "utf8");
if (/giftee|receiver/i.test(notifyShared.replace(/\/\/.*$/gm, ""))) fail("_shared/notify.ts must never handle the giftee; match messages only link to the person's own page.");
if (!/alter table app\.participants[\s\S]*participants_contact_format/.test(sql)) fail("Contacts must keep their format check (participants_contact_format).");

// 4. The draw function and the tests share one implementation.
const fn = readFileSync("supabase/functions/draw/index.ts", "utf8");
if (!fn.includes('from "../_shared/draw.ts"')) fail("The draw edge function must import ../_shared/draw.ts.");
if (!fn.includes('from "../_shared/scheduled.ts"')) fail("The draw edge function must run scheduled draws through ../_shared/scheduled.ts (tested).");

// 5. Link previews only fetch public addresses, through the tested checks.
const preview = readFileSync("supabase/functions/link-preview/index.ts", "utf8");
if (!/isSafeUrl/.test(preview) || !preview.includes('from "../_shared/preview.ts"')) {
  fail("link-preview must check every URL (and redirect) with isSafeUrl from ../_shared/preview.ts.");
}
if (!/redirect:\s*"manual"/.test(preview)) fail("link-preview must follow redirects manually so each hop is checked.");

// 6. Amazon affiliate links and photos: one builder, always marked sponsored.
// Photos may only be Amazon's affiliate image links for an ASIN (the widget host,
// or the same /images/P/{ASIN} image on Amazon's CDN), built in amazon.ts and
// hotlinked. Scraped image IDs (/images/I/...), other Amazon image hosts and
// copies saved into the repo are all blocked (CONTRACT.md "Affiliate links").
const amazonTs = join("src", "lib", "gifts", "amazon.ts");
for (const file of walk("src")) {
  const text = readFileSync(file, "utf8");
  if (file !== amazonTs && /amazon\.com\/(dp|gp)\//.test(text)) {
    fail(`${file} builds an Amazon link by hand; use amazonUrl() from src/lib/gifts/amazon.ts.`);
  }
  if (file !== amazonTs && /amazon-adsystem\.com|media-amazon\.com/.test(text)) {
    fail(`${file} builds an Amazon image URL by hand; use productImages() from src/lib/gifts/amazon.ts.`);
  }
  if (/images-amazon\.com|ssl-images-amazon|media-amazon\.com\/images\/(?!P\/\$\{)/.test(text)) {
    fail(`${file} uses a scraped Amazon image URL; only the ASIN-based affiliate image links are allowed (CONTRACT.md).`);
  }
  if (/amazon-adsystem\.com\/(?!widgets\/q\?)/.test(text)) {
    fail(`${file} uses an Amazon ad host other than the AsinImage widget.`);
  }
  for (const m of text.matchAll(/href=\{amazonUrl\([^}]*\}/g)) {
    const tag = text.slice(text.lastIndexOf("<", m.index), text.indexOf(">", m.index) + 1);
    if (!/rel=\{AFFILIATE_REL\}/.test(tag) || !/target="_blank"/.test(tag)) {
      fail(`${file}: every Amazon link needs target="_blank" rel={AFFILIATE_REL} (sponsored nofollow noopener).`);
    }
  }
}

// Never rehost Amazon photos: no Amazon images saved into public/ or art/.
for (const dir of ["public", "art"]) {
  for (const file of walk(dir)) {
    if (/\.(jpe?g|png|webp|gif|avif)$/i.test(file) && /(amazon|asin|\b[B0-9][A-Z0-9]{9}\b)/i.test(file.split("/").pop())) {
      fail(`${file} looks like a saved Amazon product photo; hotlink Amazon's affiliate image instead (CONTRACT.md).`);
    }
  }
}

// 7. Front door and sign-in (CONTRACT.md "Accounts"): opening the app always shows the welcome,
// the dashboard is /home, and /signin is email + password (no emailed-code page, no admin link).
if (!app.includes('if (path === "/") return <Splash />;')) fail('"/" must always render the Splash welcome (the dashboard lives at /home).');
if (!app.includes('if (path === "/home") return <Home />;')) fail('The home dashboard must be routed at /home.');
const signInPage = readFileSync(join("src", "pages", "SignIn.tsx"), "utf8");
if (!/signInWithPassword/.test(signInPage) || !/signUpWithPassword/.test(signInPage)) fail("/signin must offer email + password sign-in and account creation.");
if (/Send sign-in email|admin\/gifts/.test(signInPage)) fail("/signin must not show the emailed-code flow or a Gift admin link.");
for (const file of walk("src")) {
  if (/auth\/v1\/otp|`otp\?|phone_change|requestAccountPhone|verifyAccountPhone/.test(readFileSync(file, "utf8"))) fail(`${file} uses emailed-code (OTP) sign-in; sign-in is email + password.`);
}

if (failures.length) {
  console.error("Guard checks failed:\n- " + failures.join("\n- "));
  process.exit(1);
}
console.log(`Guard checks passed (${tables.length} tables, ${hrefs.size} in-app links checked).`);
