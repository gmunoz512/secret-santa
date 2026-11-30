# Notes for agents working on this repo

Read these first, in order: `CONTRACT.md` (architecture + security rules),
`FEATURES.md` (what exists and where), `STYLEGUIDE.md` (how it should look and read).

- Run `npm run verify` before every commit. Never bypass it; `npm run build` runs it anyway.
- Never weaken the data access rules in CONTRACT.md to fix a bug. If an RPC can't do something, add or change an RPC.
- Schema change = new migration file + guard checks still pass + `npm run smoke:api` against the live project.
- UI change = phone (390x844) and desktop (1440x900) screenshots of every main screen reviewed before calling it done (`npm run e2e -- <url> <dir>` and `npm run screens -- <url> <dir>`, then contact sheets). Both layouts (bottom tabs on phone, sidebar on desktop) must keep working.
- Never send email or messages to real people from tests. The smoke tests create throwaway exchanges with fake names, `@example.com` emails and `555-01xx` numbers only. There are no accounts; don't add any (CONTRACT.md).
- Messaging: every message is built in `supabase/functions/_shared/notify.ts` and must only carry a private link, never who someone drew. Provider keys live only in Supabase Edge Function secrets (README); without them the sender is a dry run. `notify.ts` has no imports (the MCP deploy tool takes at most a few files per call); `contact.ts` is shared with the client via `src/lib/contact.ts`. After editing either, redeploy both `notify` and `draw`. Lost-link testing from one machine hits the 10-per-IP-per-hour limit; vary the contact or wait. `npm run screens:msg -- <url> <dir>` captures the messaging screens.
- Generated images: sources in `art/gen/*.jpg`, shipped as resized WebP in `public/img/` (occasions 360², themes 960×720 + 360×270 `-sm`, splash 1200×900, quick start 1024×576, gift guide cards 640×480 `guide-*.webp`).
- Gift Guide: add or change products only in `src/lib/gifts/catalog.ts` (real ASINs, approximate prices) and build links only with `amazonUrl()`. Product photos only through `productImages()` (hotlinked Amazon ASIN images or a brand photo); never save Amazon images into the repo. When adding a product, check that its Amazon image is real and shows the right product, or set `brandImage`.
- Name: the app is **Santaclo** (renamed from Santaclaude on Nov 30, 2026), live at https://santaclo.app. Internal identifiers keep the old `santaclaude` prefix on purpose: browser storage keys (`santaclaude:*`, renaming them would wipe people's saved exchanges), the pg_cron jobs and the Vault key name. Old URLs (santaclaude.vercel.app) keep working, so links already sent still open.
- Owner: German Munoz. He has a design background: keep the UI specific and restrained; no generic template look.
