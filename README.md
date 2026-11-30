# Santaclo: Secret Santa, sorted

A small web app for running a Secret Santa gift exchange from one link: pick an
occasion and theme, invite people (link, QR, message), keep couples apart, draw
names now or on a schedule, share wishlists with product photos, and ask your
giftee questions anonymously. No accounts: everything works through links.

- Feature map: [FEATURES.md](FEATURES.md)
- Architecture and security rules: [CONTRACT.md](CONTRACT.md)
- Style guide: [STYLEGUIDE.md](STYLEGUIDE.md)

## Develop

```bash
npm install
npm run dev          # http://localhost:5173 (uses the live Supabase project)
npm run verify       # guards + typecheck + lint + tests
npm run build        # verify, then production build into dist/
```

## Amazon Associates tag

Gift Guide links carry `?tag=emeraldglass-20`. To change it, set `VITE_AMAZON_ASSOCIATE_TAG` in Vercel → secret-santa → Settings → Environment Variables (Production and Preview) and redeploy, or change the default in `src/config.ts`.

## Sending private links (email and text)

Messages go out from the Supabase `notify` edge function. Until keys are set it runs in **dry run**: nothing is sent, and organizers see "Sending not set up yet". To switch on, add these as Supabase Edge Function secrets (Dashboard → Edge Functions → Secrets, or `supabase secrets set NAME=value`); no redeploy needed:

| Secret | Example |
| --- | --- |
| `RESEND_API_KEY` | `re_…` from resend.com → API Keys |
| `RESEND_FROM` | `Santaclo <hello@yourdomain.com>` (domain verified in Resend) |
| `TWILIO_ACCOUNT_SID` | `AC…` from the Twilio console |
| `TWILIO_AUTH_TOKEN` | from the Twilio console |
| `TWILIO_FROM` | `+1…` (your Twilio number) or `MG…` (a Messaging Service) |
| `SITE_URL` (optional) | defaults to `https://santaclo.app` |

Never put these in Vercel or any `VITE_` variable; the browser must not see them.

## Gift admin (German only)

Private page: **https://santaclo.app/admin/gifts#signin** (not linked anywhere; without a sign-in in progress or an admin session the address shows the normal "Nothing under this tree" page and none of the admin code is downloaded).

How to sign in:
1. Open https://santaclo.app/admin/gifts#signin, type your admin email and tap **Email me a sign-in link**. The page answers the same way for any address; only addresses on the server-side admin list get an email (from Supabase, `noreply@mail.app.supabase.io`; check Junk the first time).
2. In the email, press and hold the link, choose **Copy**, and paste it into **Paste the sign-in link from the email** on the same page, then tap **Sign in**. (If you tapped the link and landed on a broken `localhost:3000` page, paste that page's address instead; it works too.)
3. You stay signed in on that device; next time just open https://santaclo.app/admin/gifts. **Sign out** is at the top of the page.

Once the Supabase Auth URL settings point at the site (Dashboard → Authentication → URL Configuration: Site URL `https://santaclo.app`, Redirect URLs `https://santaclo.app/**`), tapping the link in the email signs you straight in and step 2's pasting is no longer needed.

Who is an admin is decided only in the database: `app.admins` (emails, not in this repo). Add one with SQL: `insert into app.admins(email) values ('someone@example.com');`. The frontend only asks `admin_check()`; every write RPC re-checks `app.is_admin()` (signed-in, non-anonymous JWT whose email is in `app.admins`), and RLS on `app.guide_gifts` allows reads to everyone and writes only to admins.

## Checks against a running site

```bash
VITE_SUPABASE_URL=... VITE_SUPABASE_ANON_KEY=... npm run smoke:api
pip install playwright && playwright install chromium
npm run e2e -- https://your-url /tmp/shots
npm run screens -- https://your-url /tmp/screens   # every screen, phone + desktop
npm run screens:msg -- https://your-url /tmp/msg   # contact picker, delivery status, lost link
```
