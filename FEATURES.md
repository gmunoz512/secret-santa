# Feature map

Every route, screen and core flow, and where it lives. Update this file in the
same change as any feature you add, move or remove.

## App frame (`src/components/Shell.tsx`)

- Desktop (≥ 960px): green sidebar with Home, My Groups, Wishes, Settings; bell and avatar top right.
- Phone: header with bow + wordmark, bell and avatar; fixed bottom tabs Home, Groups, Wishes, Settings.
- **Bell** (`Bell`): red dot when any saved group has anonymous messages you haven't seen; the menu links to each group's match tab. Reading the match tab clears it.
- **Avatar** (`Avatar`): initials from your name on this device; menu links to My groups and Settings.
- Toasts (`src/components/Toast.tsx`) confirm copies and draws.

## Routes

| Route | Screen | File |
| --- | --- | --- |
| `/` | Home: hero, "Your groups" (up to 3 cards, or an empty card), "More from Santaclaude" cards | `src/pages/Home.tsx` |
| `/groups` | My groups: every group saved on this device, plus "Have a link?" box that opens a pasted invite or private link | `src/pages/Groups.tsx` |
| `/wishes` | Wishes: per group, edit your wishlist and see your match's list (only after you've turned over your tag) | `src/pages/Wishes.tsx` |
| `/settings` | Your name on this device, forget all groups, how privacy works | `src/pages/Settings.tsx` |
| `/ideas` | Gift inspiration by budget | `src/pages/Ideas.tsx` |
| `/new` | Create a group (name, budget, date, note, organizer name/email, "taking part" toggle) | `src/pages/NewExchange.tsx` |
| `/join/:code` | Invite page: group details, who's joined, join form; closed state after the draw | `src/pages/Join.tsx` |
| `/p/:token` | A person's private group page (tabs below). `?tab=match|wishlist|group|organize` opens a tab | `src/pages/PersonPage.tsx` |
| anything else | "Nothing under this tree" 404 (also bad invite/private links) | `src/pages/NotFound.tsx` |

## Group card (`src/components/GroupCard.tsx`)

Icon, title, note (or organizer), status pill, stats (exchange date, budget, participants, draw status), actions:

| Who / state | Primary (red) | Outlined | `…` menu |
| --- | --- | --- | --- |
| Organizer, before draw | Draw names (disabled under 3 people; asks to confirm) | View wishlists, Invite people (share sheet on phones, copy on desktop) | Open group page, Copy my private link, Remove from this device |
| Anyone after draw, in the draw | See your match | View wishlists, Open group | same |
| Otherwise | Open group | View wishlists, Open group/Invite | same |

A saved link that stops working (person removed) shows a muted card with "Remove from this device".

## Private page tabs (`/p/:token`)

| Tab | Who sees it | What it does | File |
| --- | --- | --- | --- |
| Your match | People in the draw | Before draw: waiting tag. After: tap-to-reveal gift tag, giftee's wishlist, anonymous thread with giftee, anonymous thread with your own Secret Santa | `src/pages/person/MatchTab.tsx` |
| Wishlist | People in the draw | Add, edit, remove items (title, link, price, notes; max 30) | `src/pages/person/MyWishlistTab.tsx`, `src/components/Wishlist.tsx` |
| Group | Everyone | Organizer's note, who's in and wishlist counts, your private link | `src/pages/person/GroupTab.tsx` |
| Organize | Organizer only | Draw names / reset draw, invite link, keep people apart, remove people, organizer in/out of draw, edit details | `src/pages/person/OrganizeTab.tsx` |

## Stored on this device (`src/lib/saved.ts`)

Saved groups (token, name, your name), your display name, which messages you've seen, which tags you've turned over. Nothing else; no accounts. Groups load through `GroupsProvider` (`src/lib/groups.tsx`).

## Core flows (covered by `scripts/e2e_flow.py`; every screen captured by `scripts/screens.py`)

1. Organizer creates a group and lands on their private page with a welcome banner and private link.
2. Organizer copies/shares the invite link.
3. Friends open the invite, join with a name (email optional), and get their own private link. Duplicate names are rejected.
4. People add wishlist items; edit and remove work.
5. Organizer adds exclusions (pairs who can't draw each other).
6. Organizer draws names (server side), from the Organize tab or the group card. Fewer than 3 people disables it; impossible exclusions show a clear error naming who is stuck.
7. Each person taps their tag to see who they drew plus that person's wishlist.
8. Giver asks the giftee a question anonymously; giftee answers their Secret Santa; both see the thread (polls every 10s). The bell shows unseen messages.
9. Organizer can reset the draw (deletes matches and messages) and draw again.
10. Home and My groups list groups opened on this device; "Remove from this device" forgets one.

## Backend

| Piece | File |
| --- | --- |
| Schema, RLS, RPC functions | `supabase/migrations/*.sql` |
| Draw algorithm (shared by edge function and tests) | `supabase/functions/_shared/draw.ts` |
| Draw edge function | `supabase/functions/draw/index.ts` |
| Browser API client | `src/lib/api.ts` |
