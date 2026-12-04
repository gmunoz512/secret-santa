# Santacló changelog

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
