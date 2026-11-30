# Architecture contract

Rules every change must keep. Guard checks in `scripts/check-guards.mjs`
enforce the mechanical ones; reviewers enforce the rest.

## Stack

- Frontend (Santaclaude): React 19 + TypeScript + Vite, static SPA hosted on Vercel (santaclaude.vercel.app / twine-santa.vercel.app). No UI framework; plain CSS with tokens (`src/styles/app.css`, see STYLEGUIDE.md), in-house line icons (`src/components/Icon.tsx`), tiny in-house router (`src/lib/router.tsx`). Two layouts: phone (bottom tabs) and desktop (sidebar) at 960px.
- Backend: Supabase project `secret-santa` (ref `gqpglwvsmyevtdnsvtwi`): Postgres + one edge function (`draw`).
- No user accounts. Identity is a per-person secret link: `/p/<token>`.

## Data access rules (security)

1. **All tables live in the private `app` schema**, which is not exposed through the Data API. RLS is enabled on every table with no policies (deny all) as a second lock.
2. **The browser only calls RPC functions** in `public` (`src/lib/api.ts`). Each one resolves the caller from their token via `app.me()` and returns only what that person may see. Never add a direct table read from the client.
3. **Tokens are stored hashed** (SHA-256). The raw token exists only in the person's link/device.
4. **Nobody can see the full draw**, including the organizer. The draw runs in the `draw` edge function using the service role; `draw_inputs` and `save_draw` are executable by `service_role` only. `save_draw` re-validates the result in SQL (complete, no self-draw, no exclusion, everyone once).
5. **The Santa's identity never leaves the database.** `get_my_view` returns the santa thread without any giver id or name.
6. Organizer-only functions call `app.organizer()`. Mutations that change the group call `app.require_open()` so nothing changes after the draw except via `reset_draw`.
7. `SECURITY DEFINER` functions always `set search_path = ''` and fully qualify names.
8. Only the publishable (anon) key may appear in client code. No service/secret keys anywhere in the repo.
9. External links (wishlist URLs) are http(s) only, opened with `rel="noopener noreferrer"`; the site sends `Referrer-Policy: no-referrer` so private links never leak to shops.

## Code rules

- The draw algorithm lives in exactly one file, `supabase/functions/_shared/draw.ts`, imported by the edge function and the tests. No imports in that file (it must run in Deno and Node).
- Schema changes are new files in `supabase/migrations/` (never edit an applied one). Apply with the Supabase MCP `apply_migration` or `supabase db push`.
- User-facing errors are written in the SQL `raise exception` message in plain English; `src/lib/api.ts` translates constraint errors.
- Keep FEATURES.md and STYLEGUIDE.md in sync with the code in the same change.

## Deploy gates

`npm run build` runs `npm run verify` first: guard checks, typecheck, lint, unit tests (including the draw algorithm). Vercel and GitHub Actions both run `npm run build`, so a failing check blocks the deploy.

Before calling a change done, also run against the deployed URL:

- `npm run smoke:api` (live API + security smoke: anon can't read tables, non-organizers can't draw, exclusions hold, santa stays anonymous)
- `npm run e2e -- <url> <out-dir>` (full browser flow at phone and desktop sizes, with screenshots)
- the self-check skill (screenshots reviewed, diff reviewed, slop score < 3)

## Known advisor findings (by design)

The Supabase security advisor reports "anon/authenticated can execute SECURITY
DEFINER function" for the 13 browser RPCs and "RLS enabled, no policy" for the 6
`app` tables. Both are intentional: the RPCs are the public API and each checks
the caller's token; the tables are meant to be unreachable directly. Any *other*
advisor finding is a real issue.
