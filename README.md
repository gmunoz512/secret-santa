# Santaclaude: Secret Santa, sorted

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
| `RESEND_FROM` | `Santaclaude <hello@yourdomain.com>` (domain verified in Resend) |
| `TWILIO_ACCOUNT_SID` | `AC…` from the Twilio console |
| `TWILIO_AUTH_TOKEN` | from the Twilio console |
| `TWILIO_FROM` | `+1…` (your Twilio number) or `MG…` (a Messaging Service) |
| `SITE_URL` (optional) | defaults to `https://santaclaude.vercel.app` |

Never put these in Vercel or any `VITE_` variable; the browser must not see them.

## Checks against a running site

```bash
VITE_SUPABASE_URL=... VITE_SUPABASE_ANON_KEY=... npm run smoke:api
pip install playwright && playwright install chromium
npm run e2e -- https://your-url /tmp/shots
npm run screens -- https://your-url /tmp/screens   # every screen, phone + desktop
npm run screens:msg -- https://your-url /tmp/msg   # contact picker, delivery status, lost link
```
