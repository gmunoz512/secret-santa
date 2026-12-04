# Santacló changelog

## Phase 2 — release candidate 1 (unreleased)

- Private personal wishlist synchronization, explicit legacy item import, revision checks and a responsive personal wishlist grid.
- Repeat completed exchanges with fresh invitations and optional directional previous-match prevention for manual and scheduled draws.
- Opt-in email RSVP and wishlist reminders, with personal opt-out and duplicate-queue prevention.
- Distributed global preview admission budget, preserving the guest fallback.

Release gates: combined CI; finalize and record database migrations; verify production schema and privileges; deploy matching link-preview, draw and notify edge bundles; verify live synthetic tests; then one frontend production deployment and live checks. No production changes are implied by this draft. Installable web app deferred.
