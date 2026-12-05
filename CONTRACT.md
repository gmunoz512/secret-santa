# Architecture contract

Rules every change must keep. Guard checks in `scripts/check-guards.mjs`
enforce the mechanical ones; reviewers enforce the rest.

## Stack

- Frontend (Santaclo): React 19 + TypeScript + Vite, static SPA hosted on Vercel at https://santaclo.app (www redirects to it). The old addresses (santaclaude.vercel.app, twine-santa.vercel.app, santaclo.vercel.app) still serve the app, but `src/lib/carry.ts` moves visitors to the same path on santaclo.app and carries only non-secret preferences in the URL fragment. Cached private links are never transferred. Nothing already saved on santaclo.app is overwritten. DNS for santaclo.app is on Cloudflare (registrar: Cloudflare), DNS-only records pointing at Vercel. No UI framework; plain CSS with tokens (`src/styles/app.css`, see STYLEGUIDE.md), in-house line icons (`src/components/Icon.tsx`), tiny in-house router (`src/lib/router.tsx`). Two layouts: phone (bottom tabs) and desktop (sidebar) at 960px.
- Backend: Supabase project `secret-santa` (ref `gqpglwvsmyevtdnsvtwi`): Postgres, pg_cron + pg_net, and three edge functions (`draw`, `link-preview`, `notify`), all deployed with `verify_jwt: false` because they authorize by token, by the service role inside, or not at all.
- **Accounts are optional and minimal.** Anyone can sign in with email + password, and create that password on the site (`/signin`, code in `src/auth/`); there is no emailed-code sign-in page (a guard blocks `/auth/v1/otp`). Email goes out only for Supabase's signup confirmation (while "Confirm email" is on) and "Forgot password?" resets. A verified account enables synchronization of its personal wishlist, private household planning profiles, its account-bound organizer exchanges and verified-email legacy exchange memberships and, for admins, `/admin/gifts`. Exchange identity is still a per-person secret link: `/p/<token>`. People get in through invite links, one-time personal links and their private link; their display name is saved on the device. Supabase Auth calls live only in `src/auth/` (and `src/admin/`); a guard fails on `/auth/v1` elsewhere or on the old account RPCs.

## Data access rules (security)

1. **All tables live in the private `app` schema**, which is not exposed through the Data API. RLS is enabled on every table with no policies (deny all) as a second lock.
2. **The browser only calls RPC functions** in `public` (`src/lib/api.ts`). Exchange RPCs resolve the caller from their private token via `app.me()`; account-private wishlist and family-profile RPCs resolve the verified owner through `auth.uid()`. Each returns only what that caller may see. Never add a direct table read from the client.
3. **Tokens are stored hashed** (SHA-256). The raw token exists only in the person's link/device.
4. **Nobody can see the full draw**, including the organizer. The draw runs in the `draw` edge function using the service role; `draw_inputs` and `save_draw` are executable by `service_role` only. `save_draw` re-validates the result in SQL (complete, no self-draw, no exclusion, everyone once).
5. **The Santa's identity never leaves the database.** `get_my_view` returns the santa thread without any giver id or name.
6. Organizer-only functions call `app.organizer()`. Mutations that change the group call `app.require_open()` so existing assignments do not change after the draw except via `reset_draw`. The separate late-cohort draw RPCs may add assignments only among confirmed newcomers; they cannot rewrite existing assignments.
7. `SECURITY DEFINER` functions always `set search_path = ''` and fully qualify names.
8. Only the publishable (anon) key may appear in client code. No service/secret keys anywhere in the repo.
9. External links (wishlist URLs) are http(s) only, opened with `rel="noopener noreferrer"`; the site sends `Referrer-Policy: no-referrer` so private links never leak to shops. Product photos (`image_url`) are https only and loaded with `referrerpolicy="no-referrer"`.
10. **Scheduled draws** run as the service role, never as a person. pg_cron (`santaclaude-due-draws`, every minute) posts `{"cron":true}` to the `draw` function only when an open exchange is due; the function asks `due_draws()` and draws each with `draw_inputs_by_id` / `save_draw_by_id` (same SQL validation as a manual draw). All four cron RPCs, plus `set_draw_error`, are `service_role` only. Anyone may post `{"cron":true}`; it can only draw exchanges whose organizer already chose that time. A failure is stored in `draw_error` (shown to the organizer only) and retried every 15 minutes.
11. **Personal invites (claim links).** `add_person` creates a participant with no usable token and a one-time `claim_code`. `claim_spot` swaps in a fresh token and clears the code, so the link works once. Trade-off, by design: the organizer can see unclaimed codes (to resend them), so until the person claims their spot the organizer could open it as them. Once claimed, the organizer has no way in.
12. **Renaming.** `rename_person(token, id, name)`: a participant can rename themselves, and a verified site admin can rename other participants in an exchange they can open, before or after the draw. Same rules as joining (1–60 characters, no duplicate ignoring case/spaces). Links, claim codes, restrictions, assignments and messages reference participant ids, never names, so a rename changes nothing else. Keep it that way: never key anything on a name.
13. **Link preview** (`link-preview`) fetches only public http(s) addresses: the host must resolve to public IPs (`isPrivateIp`), redirects are followed by hand (max 4) and each hop re-checked, 6s timeout, first 400KB only, and it returns nothing but an https image URL. Shops that block bots just get the gift icon.
14. **Legacy global account links were removed** (`20261130181000_drop_accounts.sql` drops `app.account_links`, `link_account`, `account_links`). Never restore them; current verified account/email membership synchronization is scoped to the caller. New organizer ownership is bound to the immutable authenticated user ID; delivery contact never transfers account ownership. Legacy organizer memberships may be attached only with a verified account and the private organizer link. Raw tokens are never stored in plaintext in the database.

## Private links by email or text (messaging)

How people find out who they drew without anyone else seeing: everyone gives an email or mobile number, and we send each person **their own private link**. The match itself is only ever on their private page.

1. **Contacts are collected** when joining (required), during the organizer's setup (required), on a personal invite (optional; the organizer may have saved one) and when the organizer adds someone by name (optional). The client validates with `supabase/functions/_shared/contact.ts` (re-exported as `src/lib/contact.ts`), and Postgres re-checks: `app.normalize_contact` accepts only a sane email or an E.164 number, and the `participants_contact_format` constraint backs it up.
2. **Who can see a contact:** the person and the organizer, nobody else. `get_my_view` adds `contact`/`contact_kind` to `me`, and to a participant only for the organizer. Delivery status (`delivery`: kind, channel, status, error, time) is organizer-only and never includes what the message said or who anyone drew.
3. **Who can change a contact:** you, any time. The organizer only for people who haven't opened their personal invite yet (`claim_code is not null`). That stops an organizer redirecting someone's match link to themselves.
4. **Messages never name the person you drew.** The match message is exactly "You've been matched in {exchange}! Tap to see who you're buying for: {link}". `supabase/functions/_shared/notify.ts` builds every message, and a guard fails if it mentions giftee/receiver. Deliveries are queued in `app.deliveries` with the person's id only; there is no column that could hold a match.
5. **Links can be re-sent because tokens are also sealed:** `participants.token_enc` is `pgp_sym_encrypt(token, key)` with the key in Supabase Vault (`santaclaude_link_key`, never in the repo). Only `claim_deliveries` (service role only) unseals it, for the sender. Lookups still use the SHA-256 hash. Older rows get sealed the next time their owner opens their page.
6. **Sending is server-side only**, in the `notify` edge function (and right after a draw in `draw`), behind a provider adapter: Resend for email, Twilio for SMS. Keys are Supabase Edge Function secrets: `RESEND_API_KEY`, `RESEND_FROM`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM` (a number or an `MG…` Messaging Service), optional `SITE_URL`. Never `VITE_`, never in `src/` (guard). A cron job (`santaclaude-send-queued`, every minute) retries anything queued or stuck.
7. **Dry run until keys exist.** A channel with any key missing logs a redacted line instead of sending and marks the delivery `dry_run`; the organizer sees "Sending not set up yet". Nothing else changes when keys are added; no redeploy needed.
8. **Lost your link?** `request_lost_links` always answers `{ok:true}`, whether or not the contact exists, and rate-limits before looking anything up: 3 per contact and 10 per IP per hour (hashed with the Vault key, rows kept a day). Links only ever go to the contact saved for that person.
9. **Throttles:** at most 5 messages per person per hour (`app.send_allowed`), so resend buttons can't be used to spam someone.
10. **Texts** start with "Santaclo:" and end with "Reply STOP to opt out."; Twilio handles STOP, and a STOPped number shows as failed with a plain reason. Every form that takes a number shows "Msg & data rates may apply. Reply STOP to opt out." and a one-line privacy note.

## Gift admin (the one sign-in)

1. Anyone may sign in; only admins (German) get `/admin/gifts` to add gifts to the Gift Guide (README "Sign in and gift admin"). The Customer/Admin switch is shown only after the server's `admin_check()` returns true.
2. Admins are the emails in `app.admins` (RLS on, no policies, no grants; data lives only in the database, never in the repo or frontend). `app.is_admin()` = authenticated, not anonymous, JWT email in `app.admins`.
3. `app.guide_gifts`: RLS read for everyone, insert/update/delete only when `app.is_admin()`. Public read goes through `public.guide_gifts()`; writes only through `admin_save_gift` / `admin_delete_gift` / `admin_list_gifts`, which raise `Not allowed.` for anyone else. `admin_check()` returns false for anon and non-admins.
4. Checks in the table too: ASIN `^[A-Z0-9]{10}$`, positive price, known category, image `https://`, never `/images/I/`, and on Amazon hosts only the official `m.media-amazon.com/images/P/{ASIN}.…` form. Blank image = Amazon's official image for the ASIN; links are always rebuilt by `amazonUrl()` (tag enforced, `rel="sponsored nofollow noopener noreferrer"`).
5. Sign-in is email + password for everyone; admin rights still come only from `app.admins` via `admin_check()` / RLS. The older `admin-link` edge function (admins only) stays deployed but unused.
6. `/admin/gifts` uses the same password session as `/signin`. It shows email and password sign-in to visitors and the ordinary 404 to signed-in non-admins. The gift manager loads only after `admin_check()` confirms access. Admin password sessions use persistent storage when Remember me is selected and tab-scoped storage otherwise.
7. Added gifts join the guide after the built-in catalog (duplicates of built-in ASINs are skipped; the 47 built-in products are unchanged) and the usual $25–50-first ordering applies to the combined list.

## Signed-in accounts and their exchanges

1. Signed out, the app never treats the device's saved name as an identity: home says "Ho ho ho!", the avatar is a generic icon, and its menu says "Not signed in" (only explicitly opened private links are accessible in the current running app).
2. `public.my_exchanges()` (authenticated only, verified non-anonymous JWT email) returns only the caller's own participant rows whose email (`participants.email`, or an email `contact`) equals the signed-in email: exchange name, the caller's name, and the caller's own personal-link token (from `token_enc`). Nothing about other participants, assignments, or other emails; non-matches return `[]`. A still-unclaimed spot added for that email is claimed for the caller (new token, nothing sent).
3. Account-imported tokens are stored separately in tab-scoped sessionStorage, visible only while the matching email is signed in. Both remembered and temporary sessions synchronize; guest access is held in memory and ends on a fresh page load, public entry or sign-out. Legacy bearer-link caches are removed without deleting server exchanges. The root requires an explicit action and offers sign-in or link recovery. A valid remembered account remains signed in.

## Code rules

- The draw algorithm lives in exactly one file, `supabase/functions/_shared/draw.ts`, imported by the edge function and the tests. The due-draw runner (`_shared/scheduled.ts`) and URL checks (`_shared/preview.ts`) follow the same rule. No imports in those files (they must run in Deno and Node).
- Wizard logic (steps, validation, what Create does) lives in `src/lib/wizard.ts` and is unit tested; `Wizard.tsx` only renders it.
- Schema changes are new files in `supabase/migrations/` (never edit an applied one). Apply with the Supabase MCP `apply_migration` or `supabase db push`.
- User-facing errors are written in the SQL `raise exception` message in plain English; `src/lib/api.ts` translates constraint errors.
- Keep FEATURES.md and STYLEGUIDE.md in sync with the code in the same change.

## Affiliate links (Gift Guide)

- Every Amazon product link is built by `amazonUrl()` in `src/lib/gifts/amazon.ts` and rendered with `target="_blank" rel={AFFILIATE_REL}` (`sponsored nofollow noopener`). Guard check 6 fails the build on hand-built `amazon.com/dp` links or a missing rel.
- Product photos are hotlinked, never downloaded or rehosted. Amazon's Associates terms let affiliates show product images only as Amazon serves them through its affiliate tools, so we use Amazon's ASIN-addressed image links, built only in `productImages()` (`src/lib/gifts/amazon.ts`):
  1. `https://m.media-amazon.com/images/P/{ASIN}.01._SCLZZZZZZZ_SX500_.jpg`. This is the image the SiteStripe / AsinImage widget serves. It's tried first because ad blockers block `amazon-adsystem.com`, so many visitors couldn't load the widget host.
  2. `https://ws-na.amazon-adsystem.com/widgets/q?…&ID=AsinImage&…&tag=…`, the widget link itself, as a fallback.
  3. Where Amazon's image for an ASIN is missing (a 1x1 pixel) or shows the wrong product, the catalog's `brandImage` hotlinks the brand's own official product photo.
  4. If every source fails at runtime, the tile shows a category icon.
- Guard check 6 allows only those two Amazon forms, and only in `amazon.ts`. It blocks scraped image IDs (`/images/I/…`), other Amazon image hosts, and any Amazon-looking image file saved under `public/` or `art/`. Guide cards use our own generated art.
- When the Creators API / PA-API is connected, switch to the image URLs it returns. Those are the officially sanctioned image links.
- Prices are approximate and always labelled ("~$24 · price may change") until a live ProductSource supplies Amazon's prices.
- The disclosure ("We may earn commissions…" + "As an Amazon Associate I earn from qualifying purchases.") appears wherever product links appear.
- The tag is public (`VITE_AMAZON_ASSOCIATE_TAG`, default `emeraldglass-20`). API keys for the Creators API / PA-API are secrets: Supabase edge function secrets only, never `VITE_`.
- We send Amazon nothing about exchanges, names or wishlists; Amazon links are not link-preview targets.

## Deploy gates

**Batched release policy.** Work on an integration/release branch rather than pushing to `main`. GitHub Actions performs builds, type checking, lint, unit/security checks and browser smoke without using Vercel builds. Retain the tested `dist/` as a private GitHub Actions artifact. Vercel automatic deployments are disabled on non-production branches by `git.deploymentEnabled`; `main` remains enabled. Keep accumulating verified changes until the release is approved and Vercel capacity is available. Merge once, then verify the production deployment status and deployed URL. A rejected rate-limited deployment is not automatically assumed to retry; use the Vercel dashboard to redeploy the approved commit once capacity returns. Do not apply production schema or Edge Function updates early unless independently necessary and backward compatible; stage and validate migrations before the release gate.

`npm run build` runs `npm run verify` first: guard checks, typecheck, lint, unit tests (including the draw algorithm). Vercel and GitHub Actions both run `npm run build`, so a failing check blocks the deploy.

Before calling a change done, also run against the deployed URL:

- `npm run smoke:api` (live API + security smoke: anon can't read tables, non-organizers can't draw, exclusions hold, santa stays anonymous, claim links work once (also after a rename), renames follow the admin/self rules and leave matches and restrictions untouched, a scheduled draw runs through cron, cron RPCs are locked, account RPCs are gone, admin RPCs refuse anon, link-preview refuses private addresses). Set `SMOKE_WAIT_CRON=0` to skip the ~2 minute cron wait.
- `python scripts/live_browser_smoke.py <url> <out-dir>` (real public Supabase reads, invalid-link handling, guest-local wishlist and retailer search on phone and desktop; blocks non-allowlisted writes). CI runs it against the built candidate; run again against the deployed site.
- `npm run e2e -- <url> <out-dir>` (mutating full browser flow at phone and desktop sizes, with screenshots). Only run in a controlled environment with `SANTACLO_ALLOW_LIVE_WRITES=1` and `SANTACLO_E2E_EMAIL` set to a mailbox you control; this creates synthetic exchange records and may send emails. Do not use real participant information. Remove synthetic test exchanges after the run.
- Before releasing email-dependent features, verify the live `notify` status reports `email: true` and a controlled test message is delivered. Supabase Auth SMTP is separate from Edge Function `RESEND_API_KEY` and `RESEND_FROM`.
- the self-check skill (screenshots reviewed, diff reviewed, slop score < 3)

## Known advisor findings (by design)

The Supabase security advisor reports "anon/authenticated can execute SECURITY
DEFINER function" for the browser RPCs and "RLS enabled, no policy" for the 6
`app` tables. Both are intentional: the RPCs are the public API and each checks
the caller's token; the tables are meant to be unreachable directly. Any *other*
advisor finding is a real issue.

## HTTP privacy hardening

Vercel sends no-referrer, no-sniff, frame-denial and restricted browser-permission headers. Private exchange, invite, auth and user dashboard routes request no-store and noindex. Client RPC requests use no-store and no-referrer. These controls supplement, not replace, the token-checked server authorization rules.

## Deferred account setup

Keep Supabase Confirm email enabled. A successful signup without a session can open Home in a verification-pending guest state. An explicit email_not_confirmed sign-in response stays on the verification screen, with resend, back to sign in and an explicit guest continuation. Only successful authentication opens the signed-in dashboard. Only the proposed email and Remember Me preference are stored in tab sessionStorage; no password, session or account-linked tokens are created. Pending setup is never an authentication identity and cannot call my_exchanges or admin RPCs. Settings supports a PKCE signup-confirmation resend. A real authenticated session clears the pending setup and resumes existing verified account synchronization. Sign-out clears pending setup. Do not disable confirmation: current server authorization relies on verified email.

**Participant photos.** Optional exchange-scoped JPEG portraits (maximum 24,576 characters as a data URI) remain in private app.participants. The token-checked set_participant_photo RPC permits only the participant or their exchange organizer to change or clear a photo. Browser square-crops/re-encodes originals locally. get_my_view returns portraits only for that exchange and the caller's own assigned receiver, never additional assignment information. Profiles remain editable after a draw without changing assignments.

**Secret reveal pictures.** Separate from profile photos, reveal_photo is never returned by general participant, invite or view RPCs. An exchange organizer can edit and preview a specific member's secret picture using token-checked RPCs. A participant requesting a reveal without a target ID can only receive their assigned recipient's secret picture after the exchange is drawn. The client requests it when the gift tag opens, with regular profile photo/initials as fallback.

**Remove exchange.** Individual removal of a verified account membership records a private, user-id scoped server hide preference, so account imports omit that exchange on every device. The authenticated RPC validates the private token and matching email before changing the caller’s preference. Explicitly reopening the private link restores it. Non-account links still use local removal; existing SHA-256 browser fingerprints remain respected. No exchange, participant or assignment is deleted. The separate Forget all action still closes the current visit.

**Recommended shopping searches.** The Gift Guide also contains curated search destinations, separate from ASIN product cards. Build those through `amazonSearchUrl()` with the same affiliate tag and `AFFILIATE_REL`. Render recommended searches in the same grid as product cards, with category illustration and explicitly labeled suggested budget (not an exact price). Do not display unverified product photos or prices. Wishlist actions save the search URL as a gift idea, with no specific item price or photo and a note explaining that the exact item must be chosen on Amazon. Search destinations are shown inside each selected budget guide, including its text searches when no brand or category filter is selected. Each tier has its own curated ideas and requests the corresponding Amazon price refinement, including open-ended ranges for $25 and under and $100 and over. This is not a guarantee of matching inventory or individual product prices.

**Gift search.** The catalog and recommended searches share a local category vocabulary, with normalization for spacing, punctuation, case, accents, plural forms and common synonyms. Text searches with no budget selected include matching recommendations from all tiers, labeled by budget; selecting a budget narrows results. Browsing without a budget or text search still displays only catalog products. Brand and category chip filters retain their existing product-only behavior.

**Real recommendation catalog migration (draft).** Budget guides display only individual ASIN product cards. The previous shopping-search dataset remains available for reference but is not shown as placeholder product cards. New product entries must have a sourced ASIN and dated price, and their image must be visually verified before release. The draft is not ready for release until each tier contains at least 50 real products.

**General invitation roster and tab session.** Successfully opened general invitation codes and titles are kept in sessionStorage for the same tab, not persistent storage, and displayed separately in Exchanges. Reading or declining an invitation does not confirm attendance. Santa’s List reflects claimed members; Naughty’s List reflects organizer-added unclaimed spots. A selected pending nickname requires explicit affirmative confirmation and a valid email. Server checks invite status, pending slot and existing saved contact, atomically updates that same participant, and queues the private link by email without returning its bearer token from the shared invite. Shared general links intentionally allow guests to self-identify unclaimed names without an organizer-saved email; they are not proof of identity. For contact-protected slots use the organizer-saved email or the personal invitation. Existing claimed members are not demoted. New guests can still join with name and email. Confirmed-by-email cards remain in the tab with a check-email label until dismissed or the session ends. Private link handling is unchanged. No private codes, email addresses or participant rosters are stored in pending-invitation storage.

**Consistent invitation covers.** Pending invitation cards store only the selected public theme identifier in addition to their existing tab-session metadata and use the same theme thumbnail helper as joined exchange cards. My Exchanges refreshes the public metadata for saved invitations (including legacy cards with no theme); offline refresh preserves the last known cover. Generic artwork is a fallback only if no theme can be resolved or its asset fails. No changes to membership or confirmation permissions.

**Responsive branded entry.** At desktop widths (960px+) and landscape widths (700px+), the welcome (guest and signed-in) and real-request loading states use a wide, viewport-height grid with the original brand/gifts art contained on the left and native actions/progress on the right. Short or zoomed windows can scroll rather than clip controls. Resizing switches guest welcome to and from the unchanged approved portrait artwork. No artificial loading delay or auth/navigation changes.

## Phase 2 privacy boundaries

- Personal wishlists and family planning profiles are private to a verified account; revision checks prevent lost updates. Household profiles are not exchange identities and cannot obtain another participant’s token, messages or assignment.
- Repeat exchanges copy names with fresh one-time invitations, not contacts, tokens, wishes or messages. Historical directional match exclusions remain private; they can prevent a draw if constraints are unsatisfiable.
- Late cohorts require at least three confirmed new members and preserve existing assignments and messages. Never reveal a full cohort draw; reset removes cohort state.
- Purchase marks are visible only to the current assigned giver, scoped to the item and draw; deleting the item or assignment removes the mark.
- Shipping addresses require recipient opt-in, are sealed at rest, and may be read only by the recipient and current assigned giver. No roster, snapshot or email includes them. Revocation, reset and expiry remove access; daily cleanup deletes expired ciphertext. Copies already made cannot be recalled.
- Reminder emails are opt-in, deduplicated and respect participant opt-out. A dedicated hourly due-reminder cron wakes the sender even with an empty delivery queue; no automatic SMS reminders.
- Non-Amazon retailer search links contain only user-entered terms. They are not live product, stock or price feeds.

- Account verification is email-only. Phone verification and phone-based ownership recovery are not offered. Phone contact details do not establish identity. Automatic SMS is not part of the current release; share private links manually, or use email notifications. Existing phone-based organizer links may be explicitly attached to a verified account.
