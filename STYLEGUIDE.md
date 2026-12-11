# Style guide

Santaclo follows German's mockup: a dark forest-green sidebar on desktop, warm
cream paper for content, ribbon red and pine green for filled actions, and muted
gold line art. Festive through materials (kraft paper, satin ribbon, pine), not
clip-art.

## Two layouts

Every screen has a phone layout (< 960px) built first and a desktop layout in
`@media (min-width: 960px)` blocks. The 15-screen flow styles live in
`src/styles/flow.css`; tokens and shared components in `src/styles/app.css`.

| Screen | Phone | Desktop |
| --- | --- | --- |
| Splash (`/`, explicit entry choice for every visit) | Compact tagline, large green Santaclo wordmark and bow above the gift photo, then stacked actions | Ribbon-framed cream panel with the wordmark and actions left of the gift photo |
| What's Your Name? | Gift tag hero, one centred pill input, red Continue, "or" divider, "Have a link? Paste it" | One card split in two: art left, form right |
| Welcome | Cream card with a satin corner ribbon, numbered steps | Same card centred, wider |
| Home | Festive banner for everyone, signed-in greeting above; a cream-and-gold "Make a wishlist!" card (icon tile, Fraunces title, one red pill button, quiet "Not now") only while a wishlist is empty; prioritized compact exchange rows, then two start cards side by side (glossy red glass Create card, frosted photo Quick Start card) | Sidebar; banner and greeting, exchange rows first in a responsive grid, then larger creation cards |
| Wizard | Four Christmas setup steps; resume/start-new draft choice; back arrow + progress dots, title, body, sticky full-width red button | Centred white card (max 640px), button bottom right |
| All Set | Deep green, gold gift with sparkles, cream summary card | Same, centred |
| Exchange page | Theme banner card with ribbon, chips (date, budget, people), menu rows; each row opens a full screen | Card + rows on the left, the open section on the right (master-detail) |
| Wishlist | Red segmented tabs, photo rows with external-link icon, add/edit in a bottom sheet; personal list has an understated sync pill and sort control | Personal list uses a photo-first responsive grid; exchange lists retain their narrow column and the sheet becomes a centred dialog |

Navigation: phone header (red bow + wordmark, bell, avatar) and a fixed bottom
tab bar (Home, Exchanges, Gift Guide, Wishlist, People; active tab red). Desktop: full-height
green sidebar with the same items, Settings at the foot, faint gold gift line art.

## Colour (tokens in `src/styles/app.css`)

| Token | Hex | Use |
| --- | --- | --- |
| `--cream` | `#F5EFE4` | Page background (paper) |
| `--card` | `#FFFCF6` | Cards, panels, inputs, menus |
| `--sand` | `#F1E6D3` | Icon tiles, tab track, hover |
| `--line` / `--line-strong` | `#E4D9C6` / `#D6C8B0` | Card borders, dividers / outlined buttons |
| `--green` / `--green-2` / `--green-deep` | `#1F3D2B` / `#2B5139` / `#162C1F` | Sidebar, avatar, secondary filled buttons / active nav / headings |
| `--red` / `--red-deep` | `#9B1C1F` / `#7E1518` | Filled actions where appropriate (Draw names, See your match, Join, Create), bow, bell dot, active phone tab, hero underline |
| `--gold` / `--gold-soft` | `#B8975A` / `#D8C39A` | Line art, twine, focus ring, note rule |
| `--ink` / `--muted` | `#1F2A22` / `#6B6F63` | Text / secondary text |

Status pills: deep green "Names Drawn"; green "Ready to draw" / "Draw scheduled"; gold "Waiting for the draw" / "Setup in progress".

## Type

- Display: **Fraunces** (variable, opsz 144 for big headlines, 400–600, italic available). Headlines, section titles, card titles, the name on the gift tag (italic), organizer notes (italic).
- Body: **Hanken Grotesk** 400–700.
- Screen titles follow the mockup in Title Case ("Create Your Account", "What's the Occasion?"); body copy, hints and errors are sentence case.

## Icons and art

- All icons come from `src/components/Icon.tsx`: 24px grid, 1.5px stroke, round caps. Don't import an icon library.
- Brand art in `src/components/Art.tsx`: `Bow` (line or filled red), `GiftLineArt` (gold), `CornerRibbon` (satin ribbon + bow on cards).
- Photography (`public/img/`): generated still lifes on cream linen or deep green, warm natural light, ribbon red accents, no text, no faces. Occasion tiles are square; theme banners 4:3. Keep new images in that family.
- Hero illustration: `public/hero-gift.webp` (desktop) and `hero-gift-sm.webp` (phone). Source in `art/hero-gift-source.jpg`. Its background was normalised to white and it's drawn with `mix-blend-mode: multiply` plus a soft radial mask, so it sits on the cream paper with no box.

## Gift Guide

- Product tiles: a square white photo area (object-fit contain, 10% inset, lazy-loaded, category icon if it fails), then the category pill (tinted by category), brand in small caps, serif name (max 3 lines), "~$price · price may change", green "View on Amazon" and outline "Add to my wishlist".
- Rows (categories, guides, brands) scroll sideways on phones with the row bleeding to the screen edge, and wrap / become a 4-column grid on desktop. Selected chip = green, selected brand = red, selected guide card = red border.
- Budget guide art: `public/img/guide-*.webp` (640×480), same cream-linen still-life family.

## Contact picker and delivery pills

- The contact picker is a `fieldset` with the `.seg` toggle (Email / Text message) then one input; phones get a compact country `select` ("🇺🇸 US +1") beside the number. The privacy line sits under it in `.field__hint`, plus the STOP note in text mode.
- Delivery pills (`.dpill`) use one or two words with a dot: green Sent, gold Sending…/Not sent, red Failed, sand No contact. Full wording lives in the sheet and the pill's title. Pills are the tap target for the contact sheet, so rows keep at most three round buttons on phones.
- "Sending not set up yet" is a gold `.send-banner` at the top of Manage Participants. Lost-link confirmation uses `.notice`.

## Inline edit

Rename people in place: a pencil `round-btn` sits before the row's other actions. Tapping it swaps the name for a gold-bordered field (44px tall, full row width) with a red ✓ save and a plain ✕ cancel. Enter saves, Escape cancels; errors appear in red under the field and never move the row's other content off screen. Use the same pattern for any future single-field edit.

## Shape and depth

- Radius: 10px small controls, 12px buttons and inputs, 14px icon tiles and menus, 20px cards and panels, pills fully round.
- Shadows are soft and warm (`--shadow-card`, `--shadow-pop`). Filled red/green buttons and primary action cards share the home card's reflective glass treatment; cream surfaces, outline controls and status pills stay restrained.
- Shared `--glass-red` and `--glass-green` gradients, rim and shadow tokens in app.css are the single source of truth for filled actions. Either color may be chosen to suit the screen. Red/green round actions use the same materials at a smaller scale, with 44px touch targets. Disabled actions lose the glow; focus outlines stay visible; reduced motion removes press translation.
- Phone Shell and standalone onboarding/confirmation pages respect all applicable safe-area insets. Keep the branded splash artwork and home holiday banner unchanged.
- Brand wordmark: Santacló with a red period, retaining the existing serif and bow treatment. The sidebar uses a lighter red period against dark green; app name, links and storage identifiers remain Santaclo.

## Motion

- One orchestrated moment: the gift tag flip on reveal (900ms) with the content below rising once. Everything else is instant or a 120ms colour change.
- `prefers-reduced-motion` disables the flip and rise.

## Copy

- Plain verbs. Buttons say what happens: "Draw Names", "Create Exchange", "Join exchange", "Add to wishlist", "Invite Participants".
- Errors say what went wrong and what to do; they never apologise.
- Never reveal or hint at who someone's Secret Santa is.

## Home (mockup v3, Nov 30 2026)

- Start cards (phone): 177px tall, 24px radius (26px desktop), padding 16/11/18/19px. Title 1.12rem in two lines with the
  chevron centred on it at the right edge; subtitle 0.73rem in two lines ("Set it up in under / 2 minutes.").
  Create = glossy red glass: a bright specular highlight top-left and a reflection along the top, deep red through the lower
  half with a lit bottom rim, a 1px light inner rim, and a soft red glow underneath.
  Quick Start = `/img/quickstart.webp` cropped toward the gifts, ribbon and hands (`object-position: 76% 32%`, scaled 1.1)
  under a warm frosted brown shade with a light top-left haze.
  Each card has a 46px frosted icon tile (15px radius, translucent white gradient, 48% white border, backdrop blur): gift for
  Create, Santa hat for Quick Start; icons drawn at 1.75 stroke.
- Header: bell is a soft lifted circle (light border + shadow). Tab bar: near-white, faint top line, 1.8-stroke icons,
  warm gray labels, active tab deep red `#8e1519`.
- Exchange rows (`HomeExchanges`): warm-white rounded row with a soft shadow, light-green 46px gift tile (52px desktop), serif name, calendar + short date ("Dec 15"),
  status pill (Active, Scheduled, Drawn, Past date or Past exchange; a past date alone never proves completion), chevron. The full cards stay on /exchanges.

## Welcome and entry loading

Use the approved dark pine velvet, poinsettia, gold snowflake rule, ivory Santacló. wordmark, and decorative gift imagery. The shared glass red primary and green secondary buttons are live controls. Do not add feature tiles or bake buttons/progress into artwork. Mobile-first centered composition scales to desktop, with safe-area padding and reduced-motion support.

The signed-out welcome screen uses the exact approved reference composition as optimized artwork, with native accessible links and buttons aligned to the painted controls. Keep its 2:3 central ratio intact. On portrait phones, fill the extra height with blended continuations of the actual top and bottom artwork, never stretch or crop the central art. Entry screens request dark-pine browser chrome via theme-color; normal pages restore cream. Signed-in visitors and an artwork load failure use the live alternate layout. Loading screens remain live text/progress UI.

## Cream dashboard visual refinements

Use the approved Flor de Pascua illustration for the shared wordmark and festive headings. Home invitation and empty-exchange cards use the ivory/gold raised finish and dark green glass invite action. Gift Guide uses the approved gift illustration beside its title and gold rule; shared affiliate notices retain their exact text and action in a tag-icon cream pill. Keep all links, headings, disclosure and actions live. Do not modify the full-bleed welcome or loading artwork.

Home invitation card uses the same raised glass edge and deeper shadow as creation cards, in cream. Keep approximately triple the previous separation below the creation cards (105px including the grid gap on phones). The start heading retains its gold rule without a flower. The shared paste-link form uses the owner's exact Dominican-style recovery label, while the recovery flow and welcome artwork stay unchanged.

Home invitation card no longer has a flower topper. A thin gold rule matching the start heading is centered in the generous gap between the creation cards and the cream invitation card; the header logo and other pages remain unchanged.

The independent other-retailer search uses the existing cream panel, outlined pill and sheet row styles. Keep the Amazon product cards and affiliate disclosure separate from the other retailer search; do not represent unverified results as product cards.
