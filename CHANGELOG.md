# Santacló changelog

## December 11, 2026

- Home shows a "Make a wishlist!" prompt (one button to the add sheet, "Not now" for 3 days) to members of an upcoming exchange who have no wishes yet.
- Wishlist nudge email built but OFF behind `app.feature_switches.wishlist_nudge` (migration not applied; see NOTIFICATION_SETUP.md). Schedule: 9, 7 and 5 days before the exchange, only while the wishlist is empty. No push notifications.

## Phase 2 — full release candidate (unreleased)

1. Verified-account personal wishlist synchronization, explicit legacy item import and revision checks.
2. Responsive personal wishlist grid.
3. Repeat completed exchanges with fresh invitations and optional private directional previous-match restrictions.
4. Opt-in RSVP and wishlist email reminders, personal opt-out, deduplication and an independent hourly scheduler.
5. Separate draws for groups of at least three confirmed late participants, without changing original assignments or messages.
6. Private, assignment-scoped, cross-device gift purchase marks.
7. Direct non-affiliate searches at Target, Walmart, Etsy, Best Buy and Sephora; no live retailer feeds.
8. Optional recipient-controlled shipping address sharing, encrypted at rest, with revocation and 30-day expiry.
9. Verified-account household planning profiles with separate private wishlists; no delegated exchange identities.

Security improvement: distributed global preview admission budget with guest fallback preserved.

Release gates: combined CI; finalize and record database migrations; verify production schema and privileges; deploy matching link-preview, draw and notify edge bundles; verify live synthetic tests; then one frontend production deployment and live checks. This candidate is not deployed. Installable web app remains deferred.

## Consolidated follow-up (staged, not deployed)

- Full-screen photographic reveal polish, draw-specific reveal state, guest recovery and organizer navigation.
- Verified phone recovery on the same email account, pending SMS provider setup.
- Guarded draw reset, optionally retaining a future schedule; cancels queued obsolete match messages.
- Organizer link delivery overview and targeted retry of failed or unsent current links.
- Lazy Settings, Privacy and Quick routes; coalesced simultaneous public provider-status checks; visual and accessibility refinements.
- Apply and verify staged account_phone, draw_reset and organizer_delivery SQL candidates before deploying the frontend. Batch deployments via the main branch only.

- Bind new authenticated organizer exchanges atomically to the verified account ID, regardless of delivery preference. Older private organizer links can be explicitly attached; legacy contact recovery remains available only for unbound records.

- Bound dashboard read concurrency to four; automatically refresh on reconnection; distinguish temporary exchange-read failures from invalid links and offer retry. Add account refresh action and sync after creation. Stage targeted lookup indexes; no production changes.

- Preserve prior accepted link status, prevent duplicate in-flight manual resends and serialize them against draw reset. Add integrated reset/resend/redraw SQL regression. Guard in-progress account sync and bounded reads against identity changes, retain loaded forms on temporary network failures, and activate previously excluded helper tests.

- Report pending manual resends accurately; serialize contact edits with reset and test contact changes after cancellation. Add browser regression for retry after temporary exchange read failure.

- Unify reveal/notification keys by draw timestamp, so renames do not re-cover an opened match. Improve keyboard radio selection, disclosure focus handling, compact SMS layout, and forced-color focus. Add mobile/desktop regressions and a consolidated release gate checklist.

- Bind tab-scoped account cache and hide/restore calls to immutable account identity; package exact tested database candidates and sender sources in CI, with a release manifest. Record successful controlled production email receipt and DMARC verification; SMS provider setup remains external.

- Remove phone-verification settings and Auth endpoints; email-only identity and account ownership. Keep phone contact details for legacy/manual sharing, explicitly disclose that automatic SMS is unavailable, and test that even a verified phone cannot independently recover an exchange. No Twilio purchase or configuration.

- Correct mobile match reveal against the approved three-stage reference: keep the raster gift visible when starting, clip the actual paper diagonally as the gesture proceeds, restore gold tear glow and gesture cue, and shape the final stationery border. Add intermediate screenshot checks and dedicated mobile WebKit coverage. No database or notification changes.

- Remove the redundant introductory match screen. Direct entry opens the interactive gift with two paper flaps around the diagonal opening, followed by the recipient card. Use the shared Santacló wordmark component and verify matching font metrics in Chromium and WebKit. No changes to assignments or delivery.

- Isolate interactive gift-screen refinements: preserve the bow and snowy scenery, confine the tear to the parcel face, use a narrow widening opening with shaded folded edges and fine gold particles. Keep the final card unchanged for separate design review.

- Final recipient screen only: trace the approved stationery outline and match reference spacing, textured cream paper, enlarged secret portrait, burgundy ribbon divider, pill buttons and foreground pine. Crop decorative assets from the approved reference. Preserve the shared wordmark and chosen secret-picture precedence; verify with distinct profile and secret fixtures. Approved interactive screen remains unchanged.

- Final reveal only: remove the cream rectangle behind holly using a true alpha matte derived from the artwork. Reposition the card and foreground pine, soften name and button weight to match the supplied reference. Add WebKit checks for actual transparent mask pixels and card position; preserve secret-picture behavior and interactive gift screen.

- First recipient reveal only: use approved glowing gift scene as full-viewport artwork with natural proportions, no drag affordance or secondary reveal text. Native gift tap/keyboard activation, soft opening bloom, reduced-motion support. Secret portrait remains fetched only after activation; final card and links unchanged. Update Chromium and WebKit regression checks.

- Mobile match route: paint the root canvas and safe areas pine green from initial load, synchronize theme color on client navigation, eliminate duplicate safe-area padding on the unopened gift screen, and blend the header toward the artwork. Preserve existing gift image proportions and reveal functionality. Native iOS browser controls and their actual tint remain browser-controlled; simulator tests verify page-level color only.

- Make the golden aura visibly emanate outward in a repeating soft expansion and fade, with a synchronized breathing glow. Keep the gift artwork and tap target stationary and disable animation for reduced-motion preferences.

- Replace the sealed gift scene with the newly approved aura artwork, cropped only to exclude the simulated phone/browser chrome and duplicate navigation. Preserve the original aspect ratio and align the real accessible tap target to the new gift bounds. Existing outward glow animation and final recipient card retained.

- Final recipient screen: use the approved higher-resolution holly and winter backdrop crops, enlarge the live circular secret portrait to approximately twice its original diameter, retain the dynamic name and wishlist/message controls, and move the foreground sprig below the controls. New secret-picture uploads attempt up to 512px within the unchanged 24,576-character encoded limit; previously stored small images must be replaced to gain detail. No database migration.

- Fit the complete mobile recipient stationery inside short usable viewports, reserving room for native browser bars and preserving 44px action targets. Resize the portrait proportionally instead of letting the full card grow beyond the screen. Verify the card bottom and both buttons at 320×568, 375×667, 390×700, 390×844, and 430×932. Prefer sharper JPEG encoding for new secret photos within the existing private storage limit; replace old photos from the original source. No DB changes.

- Secret reveal portraits now target 768 × 768 pixels with up to 256 KiB of JPEG bytes. Adaptive high-quality encoding and metadata stripping remain local; normal avatars retain the 24,576-character limit. The matching backwards-compatible private database migration preserves organizer and assigned-recipient authorization.

- Approved recipient-only polish: reuse the existing Santa’s List mascot in an independent gold divider, crop the duplicate holly from the winter backdrop, keep the card holly and secret portrait, and inset both action buttons with extra bottom clearance. WebKit tests verify actual inner SVG frame containment at five phone viewport sizes. Landing screen remains unchanged pending separate design approval.

- Continuous signed-in portrait landing: retain the exact existing wordmark and live glass controls; feather the original velvet/gift artwork into the shared pine canvas, eliminate the blank flex spacer, and let the decorative gift scenery fill the remaining viewport. Browser chrome remains OS-controlled. Test signed-in landing at four mobile viewport sizes. Guest exact poster, desktop, and recipient reveal are unchanged.

- Fix exchange organizer menu clipping: allow the card's action popover to overflow above the roster while preserving the rounded decorative banner; keep menu actions at least 44px tall. WebKit tests cover long exchange titles, four phone sizes, and real pointer hit-testing on every menu action. No data or permission changes.

- Group match navigation corrections with the exchange menu fix: View My Match skips the gift animation, the recipient wishlist opens only from the card, and both match headers use the standard back arrow with centered wordmark and no gift shortcut.

- Remove the horizontal seams on the mobile recipient screen: use the same pine canvas as browser chrome and follow-on panels, fade the upper landscape into it, and feather the lower ground lighting and pine sprig. Add screenshot pixel checks on five phone sizes to guard against recurrence. Card geometry and match functionality unchanged.
