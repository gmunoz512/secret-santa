# Consolidated release #78 — production gate

Do not merge or deploy until the owner approves the batch and Vercel has capacity.
No test may create real exchanges or send messages without a controlled test account and explicit approval.

## Candidate gates

- [ ] All current-head CI jobs green, including unit, database and phone/desktop browser tests.
- [ ] Review screenshots: splash, creation, organizer dashboard, invite, match reveal, wishlist, settings and 320px layout.
- [ ] Verify the organizer account-ID binding, guest path, cross-account access rejection and legacy attachment with synthetic data.
- [ ] Confirm reset, redraw, delivery status and resend rules in disposable PostgreSQL.
- [ ] Confirm actual email/SMS provider configuration and controlled delivery; dry runs and provider acceptance are not inbox delivery.
- [ ] Verify live database schema, grants and backup/rollback plan before applying candidate SQL. Do not overwrite unrelated exchanges.

## Approved release order

1. Record the tested commit and current production frontend/backend revisions.
2. Convert staged candidates to ordered migrations: account_phone (includes ownership columns), organizer_ownership, draw_reset, organizer_delivery (includes indexes and contact/resend serialization). Review grants and schema dependencies.
3. Apply backend changes and verify existing RPCs remain compatible with the current live frontend.
4. Verify notification provider configuration and scheduled draw readiness without sending unsolicited messages.
5. Merge the exact verified candidate into main once; allow one production build.
6. Verify successful Vercel deployment and run read-only live browser smoke.
7. Validate controlled organizer recovery and delivery with explicit owner authorization.

If any check fails, stop the release. Preserve exchange data; do not reset or redraw live exchanges as part of testing.
