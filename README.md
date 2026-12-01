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

## Sign in and gift admin

Anyone can sign in: tap the round avatar in the header → **Sign in** (or open https://santaclo.app/signin), type your email and password, and tap **Sign in**. New here? Tap **New here? Create an account**, then choose a password on the site. While Supabase's "Confirm email" setting is on, Supabase emails a confirmation link after that; open it in the same browser to finish, and you're signed in. Accounts made with the old emailed-code sign-in have no password yet: use **Forgot password?**, which emails a reset link, then choose a password on the site. The session stays on that device; the avatar menu shows **Sign out** with your email. After sign-in you land on the home dashboard (`/home`): it lists every Secret Santa where you joined (or were added) with that email, plus anything saved on the device. Personal links still work without an account.

**Gift admin.** Sign in on /signin with your admin email and password (or at https://santaclo.app/admin/gifts); the Admin view appears only when the server confirms the account is an admin. Select **Remember me** to stay signed in when you close and reopen the browser. With it unchecked, your session is kept in the current tab and survives reloads. After sign-in, use **Customer** and **Admin** to switch views. In the customer view, the switch is in the avatar menu and appears only to accounts on the server-side admin list.

To reset a password, choose **Forgot password?**: Supabase emails a reset link; open it in the same browser and choose a new password on the site. Admins can also change it in Gift admin.

One-time Supabase dashboard setup (not possible from the repo):
- Authentication → URL Configuration: Site URL `https://santaclo.app`; allow `https://santaclo.app/signin` in Redirect URLs so confirmation and reset links return to the sign-in screen.
- Authentication → Emails → SMTP: Supabase's built-in mailer sends only a few emails per hour and is meant for testing (its docs say it only delivers to the project team's addresses). Add a custom SMTP sender before real people sign in.

Who is an admin is decided only in the database: `app.admins` (emails, not in this repo). Add one with SQL: `insert into app.admins(email) values ('someone@example.com');`. The frontend only asks `admin_check()`; every write RPC re-checks `app.is_admin()` (signed-in, non-anonymous JWT whose email is in `app.admins`), and RLS on `app.guide_gifts` allows reads to everyone and writes only to admins.

## Checks against a running site

```bash
VITE_SUPABASE_URL=... VITE_SUPABASE_ANON_KEY=... npm run smoke:api
pip install playwright && playwright install chromium
npm run e2e -- https://your-url /tmp/shots
npm run screens -- https://your-url /tmp/screens   # every screen, phone + desktop
npm run screens:msg -- https://your-url /tmp/msg   # contact picker, delivery status, lost link
```
