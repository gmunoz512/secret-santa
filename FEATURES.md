# Feature map

Every route, screen and core flow, and where it lives. Update this file in the
same change as any feature you add, move or remove. Screen numbers follow
German's 15-screen flow mockup (Nov 30, 2026).

## App frame (`src/components/Shell.tsx`)

- Desktop (≥ 960px): green sidebar with Home, Exchanges, Gift Guide, Wishlist, People, and Settings at the foot; bell and avatar top right on every screen.
- Phone: safe-area-aware header with bow + Santacló. wordmark, bell and avatar; fixed bottom tabs Home, Exchanges, Gift Guide, Wishlist, People. Shared red/green glass action styles apply throughout the app; the cream secondary controls remain understated.
- `chrome` prop (phone only): `full` (header + tabs), `back` (tabs, no header; screens draw their own back arrow), `bare` (nothing; splash, auth, wizard, All Set).
- **Bell**: notifications for matches, exchanges due in seven days, and unread anonymous messages, newest first, each with a relative time ("3h ago", "Yesterday", "6d ago") from the event itself (draw time, start of the seven-day window, latest message). Red dot and per-item unread dot only for unread items; opening the bell marks them read on this device, so an old match never looks new again after a reload.
- **Avatar**: initials from the name saved on this device; menu links to Exchanges and Settings.
- Toasts (`src/components/Toast.tsx`) confirm copies, draws and saves.

## Routes

| # | Route | Screen | File |
| --- | --- | --- | --- |
| 1 | `/` | Splash: Santaclo wordmark and gift photo with Get Started, "Have a link? Paste it", and "Lost your link?". All visitors make an explicit choice; signed-out visitors can sign in, start as a guest, or open/recover a private link | `src/pages/Splash.tsx`, `src/components/OpenLink.tsx` |
| 2 | `/name` | "What's Your Name?": saves your name on this device, plus "Have a link? Paste it". Replaces sign-up/log-in (no accounts) | `src/pages/NameStep.tsx` |
| 3 | `/welcome` | Welcome card with the 4 steps and Create an Exchange / Maybe later | `src/pages/Welcome.tsx` |
| 4 | `/home` | Home (mockup v3; the Home tab, brand logo and post-sign-in destination): festive banner for all users, verified membership-name greeting for signed-in users, prioritized exchange rows (active/upcoming before past), a "Make a wishlist!" prompt (see below) when you are in an exchange with an empty list, then glass Create New Exchange and Quick Start cards; invite/private-link access and load/retry states | `src/pages/Home.tsx`, `src/components/HomeExchanges.tsx` |
| 5–11 | `/new/:step` | Christmas-only wizard: `details`, `draw`, `note`, `theme` (old setup URLs redirect safely) | `src/pages/Wizard.tsx`, `src/lib/wizard.ts` |
| 12 | `/ready/:token` | All Set: verified summary, Invite Participants (share sheet / copy), Manage People & Restrictions, View Exchange; loading and recovery on failure | `src/pages/Ready.tsx` |
| 13–14 | `/p/:token/:section?` | Exchange page (sections below). Old `?tab=` links still work | `src/pages/PersonPage.tsx`, `src/pages/exchange/sections.tsx` |
| 15 | `/wishes` | My Wishlist: My List heading, exchange / Personal (private) picker, `+` adds an item. `#<token>` preselects an exchange, `?add=1` opens the add sheet. Gift ideas live in the Gift Guide tab | `src/pages/Wishes.tsx` |
| | `/gifts` | Gift Guide (Amazon affiliate): search, Shop by Category chips, Top Gift Guides budget cards, Shop by Brand, Wish of the Week, product tiles with View on Amazon + Add to my wishlist, disclosure + "Read more" sheet. Filters live in the URL (`?q=&cat=&budget=&brand=`) | `src/pages/GiftGuide.tsx`, `src/components/gifts.tsx`, `src/lib/gifts/` |
| | `/quick` | Quick Start: one form (name, date, budget, your name), skips the wizard | `src/pages/Quick.tsx` |
| | `/exchanges` | Every exchange on this device + "Have a link?" box | `src/pages/Exchanges.tsx` |
| | `/people` | Who's in each exchange, who still needs a wishlist, and a Wishlist button to view each person's exchange list | `src/pages/People.tsx` |
| | `/settings` | Your name, "On another phone or computer" (paste your private link), forget exchanges, how privacy works | `src/pages/Settings.tsx` |
| | `/join/:code` | Invite page with the exchange's theme banner, note, who's in, join form; closed after the draw | `src/pages/Join.tsx`, `src/components/InviteHead.tsx` |
| | `/claim/:code` | One-time personal invite for someone the organizer added by name | `src/pages/Claim.tsx` |
| | `/signin` | Email + password for everyone (avatar menu → Sign in): Sign in, "New here? Create an account" (choose a password on the site, `?mode=create`), and "Forgot password?" (emails a reset link, `?mode=forgot`). Lands on `/home` | `src/pages/SignIn.tsx`, `src/auth/session.ts` |
| | `/admin/gifts` | Gift admin listing workspace, with email/password sign-in and Remember me | `src/pages/AdminEntry.tsx`, `src/admin/` |
| | anything else | "Nothing under this tree" 404 (also bad and used links) | `src/pages/NotFound.tsx` |

Moved: `/groups` → `/exchanges`, `/ideas` → `/gifts`, `/new` → `/new/occasion`, `/start` → `/`, `/signup` → `/signin?mode=create`, `/login` → `/signin`.

## Wizard (screens 5–11)

State lives in `sessionStorage` (`santaclaude:wizard`). Returning to unfinished setup offers Resume setup or Start a new exchange. New exchanges are Christmas-only and created at final **Create Exchange** confirmation. Existing exchanges keep their occasion and links. A returned token is saved before scheduling, so a scheduling failure resumes the same exchange. Participants and restrictions are managed after creation.

| Step | What it does |
| --- | --- |
| Details | Exchange name, date, budget (preset list + no budget), your name if the device doesn't know it |
| When to draw | "Draw names now" (you press Draw on the exchange page once people are in) or "Schedule a draw" (date + time, at least a minute ahead) |
| Note | Up to 250 characters, shown on the invite and exchange page |
| Theme | Gift box, Ornaments, Snowy trees, Red wrapping, Warm lights, Cozy knit. Drives the banner on the invite and exchange page |

## Exchange page sections (`/p/:token/<section>`)

Phone shows the card + menu, and each row opens its section full screen. Desktop shows the menu on the left and the open section on the right.

| Who / state | Rows |
| --- | --- |
| Organizer, before the draw (screen 13) | Invite Participants, Manage Participants, Edit Details, Draw Names, View Link / QR, My Wishlist (if taking part) |
| Organizer, after the draw (screen 14) | View My Match, My Wishlist, Exchange Chat (unread count), Manage Participants (rename only), Exchange Details |
| Participant, after the draw | View My Match, My Wishlist, Exchange Chat, Participants, Exchange Details |
| Participant, before the draw | View My Match (waiting), My Wishlist, Participants, Exchange Details |

- **Draw Names**: draw now (3+ people) or schedule/cancel a draw; a failed scheduled draw shows its reason.
- **Manage**: add by name, rename, remove, keep apart (sheet), organizer in/out of the draw. After the draw only renaming is allowed.
- **Participants**: everyone's name and wishlist status; tap Wishlist beside a name to view their exchange list (everyone in the exchange can view everyone else's; personal private lists stay private, purchase marks stay with the assigned giver). You can rename yourself (a site admin with access to the exchange can rename others).
- **View My Match**: tap-to-reveal gift tag, then the giftee's wishlist.
- **Chat**: "To <giftee>" and "From your Santa" threads, anonymous, polls every 10s.
- `…` menu: edit, reset the draw (organizer), forget this device (this exchange, this device only), remove exchange (account-wide when linked to the signed-in account; otherwise device only). Home exchange rows use the saved theme photo.

## Gift Guide (`src/lib/gifts/`)

- `catalog.ts`: 47 hand-picked, real Amazon.com products (ASIN, name, brand, approximate price, categories, search keywords), the categories, the 4 budget guides, the featured brands and the Wish of the Week shortlist (rotates weekly). Budget edges go to the cheaper guide ($25 = "$25 & Under").
- `amazon.ts`: `amazonUrl(asin)` builds every Amazon link as `https://www.amazon.com/dp/{ASIN}?tag={tag}`; `AFFILIATE_REL` = `sponsored nofollow noopener`; prices shown as "~$24 · price may change".
- `filter.ts`: search (every word must match name, brand or keywords; case/accent/apostrophe-insensitive) AND category AND budget AND brand. Results list the $25–50 gifts first (`frontLoad`); everything else keeps its catalog order behind them, including $25 & Under.
- `productSource.ts`: the `ProductSource` adapter the page talks to. Today `curatedSource()`; a live Creators API / PA-API source plugs in here (keys server-side in a Supabase edge function).
- Add to my wishlist: one exchange = one tap; several = a picker sheet; none = "Create an exchange". Saves title, the tagged Amazon link, "~$X" and "Brand, from the Santaclo gift guide". Already-added items toast instead of duplicating.
- Photos: every tile and the Wish of the Week show a product photo. `productImages()` tries Amazon's ASIN image on its CDN, then Amazon's AsinImage widget link, or uses the brand's photo for the 5 products where Amazon's image was missing or wrong (Ember, Therabody, Barefoot Dreams, YETI, Victorinox). Images are hotlinked, lazy-loaded, and fall back to a category icon. Added wishlist items carry the photo.
- Tag: `VITE_AMAZON_ASSOCIATE_TAG` (Vercel, Production + Preview), default `emeraldglass-20` in `src/config.ts`.

## Wishlist items (`src/components/Wishlist.tsx`)

Title, link, price, notes, max 30. When an item has a link, `link-preview` fetches the page's `og:image` server-side; rows show that photo or a gift icon.

## Renaming people (`EditableName` in `src/components/flow.tsx`, `src/lib/names.ts`)

Pencil → text field with save (✓) and cancel (✕); Enter saves, Escape cancels. Used in Manage Participants (before and after the draw) and Participants. The field checks for empty, over 60 characters and duplicate names (ignoring case and spaces) before saving; `rename_person` enforces the same rules and who may rename whom. Links, restrictions, matches and messages are keyed by id, so nothing else changes.

## Private links by email or text (`src/components/ContactField.tsx`, `Delivery.tsx`, `LostLink.tsx`)

- **Contact picker**: Email / Text message toggle, then an email, or a country picker (US first, 36 countries) and a mobile number, normalised to E.164. Required on Join, Quick Start and the wizard's details step; optional on personal invites (shows the organizer's saved one masked, e.g. "•••• 4477") and when adding someone by name.
- **What gets sent** (server-side, `notify` edge function): "created" to the organizer, "joined" when you join, "invite" when the organizer adds you with a contact, "match" to everyone right after the draw (manual or scheduled), "lost_link" on request. Every message is just your private link (or one-time invite link).
- **Manage Participants** (organizer): a status pill per person (Sent by email/text · Sending… · Failed · Not sent · No contact). Tap it for the contact sheet: see the contact, change it while they're still pending, see the last message and error, resend. "Resend links to everyone" under the list. A yellow "Sending not set up yet" banner while providers have no keys.
- **Your own contact**: under "Your contact" (View Link / QR and Exchange Details), with Change.
- **Lost your link?**: on the splash and under every "Have a link? Paste it" box. Same answer whether or not the contact matches.

## Optional accounts

Signing in is optional (avatar menu → Sign in; email + password, and new people create their password on the same page). Signed out, home says "Ho ho ho!" and the avatar shows a generic icon with "Not signed in". Signed in, home keeps the festive banner, greets you by name when available from the matching membership, and lists the Secret Santas your email is part of (`my_exchanges()`, combined only with guest links explicitly opened in the current running app; imported links stored in the current tab and cleared on sign-out); admins also get the Customer/Admin switch. You get in through invite links, one-time personal links and your private link; your name is saved on the device. On a new device, open or paste your private link ("Have a link? Paste it" on the splash, name step, My exchanges and Settings; `src/lib/links.ts`).

## Moving to santaclo.app (`src/lib/carry.ts`)

Opening any old address (santaclaude.vercel.app, twine-santa.vercel.app, santaclo.vercel.app) jumps to the same page on santaclo.app and brings only non-secret display preferences; old cached exchange links are not transferred.

## Stored on this device (`src/lib/saved.ts`)

Exchanges a guest explicitly opened (private link, invite, personal invite, or one they created) are remembered on the device, one localStorage entry per exchange (`santaclo:device-exchange:<fingerprint>`), so Home, Wishlist and the Gift Guide picker still find them after a reload or reopening the app. Cleared by sign-out, Settings → "Forget this device" and the exchange `…` menu ("Forget this device", "Remove exchange"). Read state and turned-over tags stay in memory only. Display name and onboarded flag persist. Legacy bearer-link caches are purged. Account links remain scoped to the signed-in account.

When an exchange loads and the private Personal list has items missing from that exchange's list, the exchange page, its My Wishlist section and the Wishlist tab show a one-tap prompt ("N private items your Santa can't see", button "Add it" / "Add both" / "Add all N") that copies them to your <exchange> list (Personal is untouched; "Not now" hides it until the count changes). On the Personal list with no exchange on the device, "Open my exchange" opens an inline paste-your-link field with "Lost your link?" email recovery.

## Core flows (covered by `scripts/e2e_flow.py`; every screen captured by `scripts/screens.py`)

1. Fresh device: splash → What's Your Name? → Continue as guest → Welcome, or optional account creation/sign-in.
2. Wizard: details → draw → note → theme → Create Exchange → All Set → manage participants, restrictions and invites on the exchange page.
3. Friends open the invite (theme banner, note), join with a name; duplicates are rejected.
4. The person added by name opens their one-time `/claim/` link; it can't be used twice.
5. Wishlists: add (with product photo from the link), edit, remove.
6. Organizer keeps two people apart and draws names (or a scheduled draw runs on its own).
7. Everyone reveals their match; the draw is a valid permutation and respects restrictions.
8. Anonymous messages both ways; the Santa's name never appears.
9. After the draw a participant renames themselves; every match stays the same. An ordinary organizer cannot rename another participant.

## Backend

- `notify` edge function: `POST {}` sends whatever is queued; `POST {"status":true}` returns `{email, sms}` (true when that provider's keys are set).

| Piece | File |
| --- | --- |
| Schema, RLS, RPC functions | `supabase/migrations/*.sql` (flow v2: `20261130150000_flow_v2.sql`) |
| Scheduled draws: pg_cron job `santaclaude-due-draws` (every minute) → `draw` function in cron mode | `supabase/migrations/20261130150100_draw_cron.sql` |
| Draw algorithm (shared by edge function and tests) | `supabase/functions/_shared/draw.ts` |
| Due-draw runner (shared by edge function and tests) | `supabase/functions/_shared/scheduled.ts` |
| Draw edge function (`{token}` manual, `{cron:true}` scheduled) | `supabase/functions/draw/index.ts` |
| Link preview edge function + URL safety checks | `supabase/functions/link-preview/index.ts`, `supabase/functions/_shared/preview.ts` |
| Browser API client | `src/lib/api.ts` |
| Occasions, themes, budgets, images | `src/lib/catalog.ts`, `public/img/` (sources in `art/gen/`) |

## Production readiness

- `/privacy`: plain-language data-use notice, reachable from Settings, the account menu and sign-in. Formal terms and privacy operator details are pending review in `LEGAL-REVIEW.md`.
- Dialogs trap keyboard focus, return focus on close, and support Escape. Shell pages include a skip-to-content link.
- CI browser smoke uses a mocked backend and blocks external network requests; it does not create live exchanges or send messages.

## Phase 6 engagement

- Wishlist has a private Personal list and exchange-specific lists. Guest lists remain browser-local. Verified accounts use an owner-scoped server list with revision checks; legacy local account lists can be imported explicitly. Add/edit/delete personal items and copy selected items into an exchange; Gift Guide offers both destinations. Cloud edits require a connection and reject stale revisions.
- Home and exchange pages show upcoming-day countdowns; organizers see counts of joined drawing participants and started wishlists. The notification bell also shows matches and exchanges due in seven days with relative timestamps and persistent read state, without revealing identities. No new push/email notifications.
- After revealing a match, gift preparation is browser-only and tied to the participant ID and draw timestamp; a redraw starts fresh. Past drawn exchanges are grouped under Past exchanges; organizers can reuse settings only, with no participants, restrictions, contacts, assignments or tokens copied.

## Festive entry screens

The public welcome page and request-driven loading screens use the approved Flor de Pascua artwork, ivory wordmark and Secret Santa subtitle, with no feature tiles. Get Started, Sign in, paste-link and recovery remain live controls. The loading bar is indeterminate and only shown while sign-in or initial invite/private exchange lookup is pending; errors return to the existing error UI. Public access rules are unchanged.

- Email confirmation no longer blocks browsing Home after signup or an unconfirmed-email sign-in response. The profile menu shows Email verification pending and links to Settings, where users may resend verification or sign in after verifying. Pending users can use normal guest features and explicit private links, but account-linked exchange recovery requires real authentication.

- Signed-out welcome uses the exact approved reference image rather than approximated gradients and independently positioned art. Get Started, Sign in, paste-link and recovery are native interactive hit targets. The original 2:3 composition scales without distortion; authenticated entry and asset-failure fallback retain live typography and buttons.

- Tall portrait entry screens extend the approved velvet artwork into the remaining viewport height. Dark pine page backgrounds and a temporary theme-color eliminate app-owned cream gutters; native browser chrome tint is browser-controlled.

## Repeat exchanges and optional previous-match rule

Before inviting new members, an organizer may import selected confirmed participants from another completed past exchange they organized. Only names are copied; fresh private invitation codes are generated. Contact details, wishes, photos and old assignments are never copied to the browser. Private historical directional constraints can be enabled or disabled before a draw; manual and scheduled draws enforce them, and SQL revalidates the result. Small groups may have predictable or impossible draws. The panel is absent for first-year exchanges without eligible history.

## Automatic reminders

Organizer controls in Exchange Details enable optional email-only RSVP and wishlist reminders. RSVP reminders are due within 48 hours of a scheduled draw, or within seven calendar days of the exchange when no draw is scheduled. Wishlist reminders target empty lists within seven calendar days of the exchange. New participants have a 24-hour grace period. Each person receives at most one queued reminder of each kind per exchange; eligibility and current email are rechecked on claim. Participant opt-out is available through their private exchange page. No new SMS or notification service.

## Late participants

After a draw and before the exchange ends, Manage Participants can invite a separate group of three or more newcomers using fresh personal links. They must all claim before the organizer draws their separate group. Only unconfirmed late invitees can be removed, provided at least three remain. Existing assignments, messages and original drawn date do not change. A single newcomer cannot be inserted without altering an existing match. Late groups do not inherit previous-year or original-group exclusions. Explicit full reset retains all participants but clears late-round markers with the assignments.

## Private gift purchase marks

After opening the gift tag, the assigned giver can mark individual recipient wishlist items as purchased, or undo a mark, from View My Match. Marks are server-side and scoped to the giver's current assignment, not exposed in recipient or organizer views. They sync through the same private link, with no account required. Stale draw timestamps or changed wishlist item content are rejected; changing an item hides its old mark and deleting an item or assignment removes its marks. This tracks self-reported purchases, not orders or payment. Existing overall preparation stages remain local.

## Other retailers

Gift Guide has a separate Shop other stores panel. It opens direct, non-affiliate search links for Target, Walmart, Etsy, Best Buy and Sephora from an editable user query, and offers a shortcut to add a chosen product URL to the existing wishlist editor. No partner catalog, live stock, price comparison, checkout or scraping is implied. Amazon product cards and affiliate disclosures remain separate and unchanged.

## Optional shipping addresses

After a completed assignment, the recipient may explicitly share a mailing address in Exchange Details for their current assigned giver. The giver opens it on the revealed Match screen only on request. No account required. Addresses are sealed with the existing Vault-backed helper, private to the two relevant participants, not in public snapshots, emails or rosters. Revocation and a full draw reset remove the stored address; read access expires after 30 days and a daily database job purges expired ciphertext. A recipient may renew or use a pickup address. Previously copied addresses cannot be recalled.

## Family profiles

Verified-account users can open Family profiles below their personal wishlist, create or rename up to 12 named household profiles, manage up to 30 items per private list, and delete an entire profile. Per-profile revision checks prevent lost edits across devices, and ownership comes from the verified account, not a name or browser-provided owner ID. A family profile is a private gift planner, not a delegated exchange identity: it cannot claim invitations, sign in as another user, read their exchange or automatically share wishlist data. Guest features remain unchanged.

## "Make a wishlist!" prompt

On `/home`, under the Ho ho ho banner, someone who takes part in an upcoming exchange and has no wishes in it sees a festive card: "Make a wishlist!", one red button "Make my wishlist" (straight to the add sheet on that exchange's list: `/wishes?add=1#<token>`), and "Not now". "Not now" hides it for 3 days on this device, per exchange (`santaclo:wishlist-prompt-dismissed:<fingerprint>`, never the raw token), then it returns if the list is still empty; an exchange joined later prompts on its own. Never shown with no exchanges, to someone sitting out of the draw, for a past exchange, for an exchange that failed to load, or on the welcome (`/`). It only reads the person's own list size and the exchange name. Logic and tests: `src/lib/wishlistPrompt.ts`, `tests/wishlist-prompt.test.ts`; component `src/components/WishlistPrompt.tsx`.

## Wishlist nudge email (built, OFF)

Migration `20261211130000_wishlist_nudge_switch.sql` adds email nudges for claimed email members whose wishlist is still empty, sent 9 days, 7 days and 5 days before the exchange date: at most three per member, one per mark (`deliveries.reminder_mark`). Each is sent only if the list is still empty at send time and stops once a wish is added; participant opt-out is honored and each person gets each mark at most once. Nudges reuse the `wishlist_reminder` message, but their emails' button "Find gift ideas" opens `/p/<token>/gifts`, which checks the private link and remembers the exchange like `/p/<token>`, then continues to `/gifts` so the Gift Guide tab is highlighted (also for the organizer's wishlist reminder). Reserved test addresses (example.com/.org/.net, *.test, *.invalid) are never nudged. They are separate from the organizer's optional wishlist reminder, except that nobody gets two wishlist emails on the same day. Everything is off until `app.feature_switches.wishlist_nudge` is true; `app.wishlist_nudge_test_exchanges` lets one approved test exchange receive nudges while the switch is off. See NOTIFICATION_SETUP.md. No push notifications. Tests: `tests/sql/wishlist_nudge.sql`.


## One share option: the group invite with your own referral id (Dec 11, 2026)
Nothing in the UI copies, shares or shows a private `/p/<token>` link. The only link anyone shares is `/join/<code>?r=<ref>` from the **Invite** page, which every member has (before and after the draw; after the draw the join page just says the exchange is closed). `<ref>` is a short per-person id (`app.participants.ref_code`), never the private token, and grants no access: opening the link shows the normal join page. Each open (once per browser per sharer) and each join through it is logged in `app.invite_events`; the organizer sees "Invites sent by" on the Invite page (`invite_stats`), admins read `admin_invite_stats()`. Migrations `members_see_invite_code` and `invite_referrals` (tests `tests/sql/members_see_invite_code.sql`, `tests/sql/invite_referrals.sql`). All sharing goes through `src/lib/shareSafe.ts`, and `npm run guards` fails any code that builds, copies or shares a `/p/` URL or calls the share sheet / mailto / sms directly. Personal one-time `/claim/<code>` invites for people the organizer added by name are unchanged. Private-link boxes were replaced by a line pointing to sign in or "Lost your link?". A signed-in person opening someone else's `/p/` link sees "This is someone else's private link".
