# Feature map

Every route, screen and core flow, and where it lives. Update this file in the
same change as any feature you add, move or remove.

## Routes

| Route | Screen | File |
| --- | --- | --- |
| `/` | Home: pitch, "Start an exchange", exchanges saved on this device, how it works | `src/pages/Home.tsx` |
| `/new` | Create an exchange (name, budget, date, note, organizer name/email, "taking part" toggle) | `src/pages/NewExchange.tsx` |
| `/join/:code` | Invite page: exchange details, who's joined, join form; closed state after the draw | `src/pages/Join.tsx` |
| `/p/:token` | A person's private page (tabs below) | `src/pages/PersonPage.tsx` |
| anything else | "Nothing under this tree" 404 (also used for bad invite/private links) | `src/pages/NotFound.tsx` |

## Private page tabs (`/p/:token`)

| Tab | Who sees it | What it does | File |
| --- | --- | --- | --- |
| Your match | People in the draw | Before draw: waiting tag. After: tap-to-reveal gift tag, giftee's wishlist, anonymous thread with giftee, anonymous thread with your own Secret Santa | `src/pages/person/MatchTab.tsx` |
| Wishlist | People in the draw | Add, edit, remove items (title, link, price, notes; max 30) | `src/pages/person/MyWishlistTab.tsx`, `src/components/Wishlist.tsx` |
| Group | Everyone | Organizer's note, who's in and wishlist counts, your private link | `src/pages/person/GroupTab.tsx` |
| Organize | Organizer only | Draw names / reset draw, invite link, keep people apart (exclusions), remove people, organizer in/out of draw, edit details | `src/pages/person/OrganizeTab.tsx` |

## Core flows (all covered by `scripts/e2e_flow.py`)

1. Organizer creates an exchange and lands on their private page with a welcome banner and private link.
2. Organizer copies/shares the invite link.
3. Friends open the invite, join with a name (email optional), and get their own private link. Duplicate names are rejected.
4. People add wishlist items; edit and remove work.
5. Organizer adds exclusions (pairs who can't draw each other).
6. Organizer draws names (server side). Fewer than 3 people disables the button; impossible exclusions show a clear error naming who is stuck.
7. Each person taps their tag to see who they drew plus that person's wishlist.
8. Giver asks the giftee a question anonymously; giftee answers their Secret Santa; both see the thread (polls every 10s).
9. Organizer can reset the draw (deletes matches and messages) and draw again.
10. Home lists exchanges opened on this device; "Remove" forgets one.

## Backend

| Piece | File |
| --- | --- |
| Schema, RLS, RPC functions | `supabase/migrations/*.sql` |
| Draw algorithm (shared by edge function and tests) | `supabase/functions/_shared/draw.ts` |
| Draw edge function | `supabase/functions/draw/index.ts` |
| Browser API client | `src/lib/api.ts` |
