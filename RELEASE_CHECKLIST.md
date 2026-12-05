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

## Preflight — December 4, 2026 (tested code 9da2c1acc329cc8f764a0b54f93be398ba54d71d)

- All three CI jobs passed: 185 unit tests, mocked phone/desktop browser tests, read-only live browser integration and external gift-image audit. Database security tests passed in disposable PostgreSQL.
- Reviewed sealed/open mobile reveal screenshots; synthetic portrait is a fixture, not a real participant. Artwork blending still has visible edges; this is not a pixel-exact design acceptance.
- Production private app tables: zero without RLS and zero direct anon/authenticated/PUBLIC grants. Checked service-only draw and delivery RPCs: neither anon nor authenticated can execute. Account and admin mutations sampled are not executable by anon.
- Security advisor: 20 informational deny-all RLS findings; 42 anonymous and 52 authenticated SECURITY DEFINER notices require intentional RPC authorization (guest links are designed to remain available). Leaked-password protection warning remains; review Auth settings. See https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection.
- Scheduled draw, delivery, reminder and shipping purge cron jobs are active. Both existing exchanges and all 18 participants are preserved; no draw or delivery test was run on them.
- Production delivery history (last seven days): 276 email and 62 SMS dry runs, zero recorded accepted sends. This does not prove current secret configuration; verify provider status and a controlled mailbox/number before declaring messaging operational.
- Latest production commit recorded a Vercel failure. Current quota cannot be verified from GitHub alone. No production merge or database mutation attempted in this preflight.
- Production has not applied the new ownership column or any of the five new public RPCs. Apply the four candidates in the order above, as one approved backend release; verify against live schema and record migration versions before merging frontend.

**Gate status:** code/tests green; release held for provider and Vercel confirmation. Do not treat this preflight as a completed production release.

Notification priority: see NOTIFICATION_SETUP.md. Stage sender hardening and run controlled provider tests before releasing live exchange notification changes.

## Release packaging and email verification

- Tested commit 44f22aaa33f9880d7ef46d604dad1bbc22dfd0e5: 187/187 unit tests, all three CI jobs successful.
- Controlled live Resend delivery passed twice; both landed in Junk. DMARC publication and Resend Insights check passed. See NOTIFICATION_SETUP.md. SMS remains a separate provider-configuration gate.
- The CI `santaclo-release-bundle` artifact packages the four ordered SQL candidates, their combined SQL, relevant edge sources and SHA-256 manifest, without touching production. The database security job must also pass for the exact packaged commit before use.
- Before any production mutation, verify the exact deployed schema and obtain a backup/recovery plan, including prior definitions of changed RPCs, indexes and grants. Apply reviewed SQL transactionally; keep new schema additive and compatible with old frontend. If a frontend release fails, preserve account ownership data rather than dropping columns. Roll back behavior with reviewed prior function definitions only if needed.
- Vercel capacity and owner release approval remain separate from build completion. No automatic merge or deployment is authorized by a successful CI run.

Owner decision: remove phone verification entirely and defer paid automated SMS. SMS configuration is not a gate for the email-only release. Existing phone-contact exchanges stay intact; private links and account attachment remain supported. The ordered `account_phone_candidate.sql` filename is retained for packaging compatibility, but its contents authorize email-only recovery.
