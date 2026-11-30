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

## Checks against a running site

```bash
VITE_SUPABASE_URL=... VITE_SUPABASE_ANON_KEY=... npm run smoke:api
pip install playwright && playwright install chromium
npm run e2e -- https://your-url /tmp/shots
npm run screens -- https://your-url /tmp/screens   # every screen, phone + desktop
```
