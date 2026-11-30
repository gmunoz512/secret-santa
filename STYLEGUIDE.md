# Style guide

Santaclaude follows German's mockup: a dark forest-green sidebar on desktop, warm
cream paper for content, ribbon red for the one action that matters, and muted
gold line art. Festive through materials (kraft paper, satin ribbon, pine), not
clip-art.

## Two layouts

| | Phone (< 960px) | Desktop (≥ 960px) |
| --- | --- | --- |
| Navigation | Header (red bow + wordmark, bell, avatar) and a fixed bottom tab bar: Home, Groups, Wishes, Settings. Active tab is red. | Full-height green sidebar: line-art bow over the cream wordmark, nav items with line icons, active item on a lighter green rounded highlight, faint gold gift box at the bottom. Bell + avatar top right. |
| Hero | Headline and subline stacked, small gift illustration at the right | Large headline left, gift illustration right |
| "Your groups" | Title + small round green `+` | Title + green pill "+ Create group" |
| Group card | Icon, title, subtitle, status pill under the title; stats as a stacked label/value list; full-width red primary button, then two half-width outlined buttons and a square `…` | Status pill top right; 4 stats in a row with thin vertical dividers; red primary, two outlined buttons, square `…` in one row |
| More from Santaclaude | Stacked outlined cards | 3 outlined cards in a row |

Build phone first; desktop overrides live in `@media (min-width: 960px)` blocks.

## Colour (tokens in `src/styles/app.css`)

| Token | Hex | Use |
| --- | --- | --- |
| `--cream` | `#F5EFE4` | Page background (paper) |
| `--card` | `#FFFCF6` | Cards, panels, inputs, menus |
| `--sand` | `#F1E6D3` | Icon tiles, tab track, hover |
| `--line` / `--line-strong` | `#E4D9C6` / `#D6C8B0` | Card borders, dividers / outlined buttons |
| `--green` / `--green-2` / `--green-deep` | `#1F3D2B` / `#2B5139` / `#162C1F` | Sidebar, avatar, secondary filled buttons / active nav / headings |
| `--red` / `--red-deep` | `#9B1C1F` / `#7E1518` | Primary action per screen (Draw names, See your match, Join, Create), bow, bell dot, active phone tab, hero underline |
| `--gold` / `--gold-soft` | `#B8975A` / `#D8C39A` | Line art, twine, focus ring, note rule |
| `--ink` / `--muted` | `#1F2A22` / `#6B6F63` | Text / secondary text |

Status pills: green "Ready to draw", gold "Waiting…", red "Names drawn".

## Type

- Display: **Fraunces** (variable, opsz 144 for big headlines, 400–600, italic available). Headlines, section titles, card titles, the name on the gift tag (italic), organizer notes (italic).
- Body: **Hanken Grotesk** 400–700.
- Hero: "Santaclaude: Secret Santa, *sorted.*" with "sorted." italic and a hand-drawn red underline (`Scribble` in `src/components/Art.tsx`). This is the only accented word in the app.
- Sentence case everywhere.

## Icons and art

- All icons come from `src/components/Icon.tsx`: 24px grid, 1.5px stroke, round caps. Don't import an icon library.
- Brand art in `src/components/Art.tsx`: `Bow` (line or filled red), `GiftLineArt` (gold), `Scribble`.
- Hero illustration: `public/hero-gift.webp` (desktop) and `hero-gift-sm.webp` (phone). Source in `art/hero-gift-source.jpg`. Its background was normalised to white and it's drawn with `mix-blend-mode: multiply` plus a soft radial mask, so it sits on the cream paper with no box.

## Shape and depth

- Radius: 10px small controls, 12px buttons and inputs, 14px icon tiles and menus, 20px cards and panels, pills fully round.
- Shadows are soft and warm (`--shadow-card`, `--shadow-pop`). Only cards, the group header, the draw panel and popovers get a shadow.

## Motion

- One orchestrated moment: the gift tag flip on reveal (900ms) with the content below rising once. Everything else is instant or a 120ms colour change.
- `prefers-reduced-motion` disables the flip and rise.

## Copy

- Plain verbs. Buttons say what happens: "Draw names", "Create group", "Join exchange", "Add to wishlist", "Keep apart".
- Errors say what went wrong and what to do; they never apologise.
- Never reveal or hint at who someone's Secret Santa is.
