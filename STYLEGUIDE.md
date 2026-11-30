# Style guide

Twine should feel like a well-made paper gift tag: festive through material and
colour, never through clip-art. One signature element (the gift tag), everything
around it quiet.

## Colour (tokens in `src/styles/app.css`)

| Token | Hex | Use |
| --- | --- | --- |
| `--frost` | `#EDF1EE` | Page background. Cool, not cream. |
| `--paper` | `#FBFCF9` | Surfaces: tag front, wish items, inputs, feature panels |
| `--spruce` / `--spruce-deep` | `#1D4433` / `#133026` | Primary buttons, headings, tag back |
| `--cranberry` | `#A8243A` | The draw only: "Draw names" button, wax seal, active tab underline, destructive confirm |
| `--brass` | `#B08A3E` | Twine, tag hole ring, focus ring, step numerals, note rule |
| `--ink` / `--muted` | `#1B2420` / `#56655E` | Body text / secondary text |
| `--line` | `#D3DDD7` | Dividers and input borders |

Cranberry is rationed. If a new screen wants red, it probably wants spruce.

## Type

- Display: **Young Serif** (one weight). Page titles, section titles, the name on the tag, organizer notes.
- Body: **Hanken Grotesk** 400/500/600.
- Scale: 14, 16, 18, 22, 28, clamp(32–44), clamp(44–72). Use the `--step-*` tokens, never raw sizes.
- Sentence case everywhere. No all-caps labels, no eyebrow labels above headings, no accenting one word in a headline.
- Line length under ~70 characters (`max-width: 34–40em` on text blocks).

## Layout

- Phone first: single column, 20–24px side padding, 44px minimum tap targets.
- Desktop (≥900px): content up to 1120px; match and organize tabs go two-column.
- Left aligned. Only the gift tag is centred.
- Hierarchy through spacing and type, not boxes. Use paper panels only for the one thing that matters on a screen (the draw panel, the join form, wish items).

## Motion

- One orchestrated moment: the tag flip on reveal (900ms), with the content below rising in once. Nothing else animates on its own.
- Respect `prefers-reduced-motion` (flip and rise are disabled).

## Copy

- Plain verbs, second person, sentence case. Buttons say what happens: "Draw names", "Join exchange", "Add to wishlist", "Keep apart".
- Errors say what went wrong and what to do; they never apologise.
- Never reveal or hint at who someone's Secret Santa is.
