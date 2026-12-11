# Production notification setup — highest priority

## Email (Resend)
The sender uses Edge Function secrets, not Supabase Auth custom SMTP.
1. Confirm santaclo.app is verified at https://resend.com/domains (SPF and DKIM).
2. Create a sending-access API key restricted to that verified domain at https://resend.com/api-keys.
3. In https://supabase.com/dashboard/project/gqpglwvsmyevtdnsvtwi/functions/secrets set RESEND_API_KEY and RESEND_FROM (e.g. Santacló <notifications@santaclo.app>, only if that domain is verified).
4. Disable click tracking for this sending domain: private bearer links must not be rewritten through tracking redirects.
5. POST {"status":true} to the notify endpoint to check credential presence without processing the queue. Presence is not delivery verification.

## SMS (Twilio)
1. In https://console.twilio.com/ confirm an active messaging account and approved sender. US 10DLC requires A2P registration; toll-free requires verification. Trial restrictions apply. Do not purchase or register without account owner approval.
2. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_FROM (approved E.164 sender or Messaging Service SID) in the same Edge Function secrets dashboard.
3. SMS consent and STOP handling are required; a phone entered by an organizer is not proof of recipient consent. Confirm approved use case before live invitations. Supabase Auth phone verification is a separate configuration.

## Controlled verification
- Never paste secrets into GitHub, chat, logs or frontend configuration.
- Setting Edge Function secrets does not require a Vercel deployment.
- Historical dry runs are terminal and will not be sent automatically on adding keys. New email sends are now operational.
- Use a dedicated synthetic exchange and a mailbox/number controlled by the owner, with explicit permission before sending. Verify provider acceptance AND actual receipt, correct private link, no match identity in messages, STOP behavior for SMS, and history status.
- Do not resend historical notifications or modify scheduled draws in real exchanges during setup.
- The staged code uses Resend idempotency keys per delivery and sanitizes provider errors. Deploy matching notify and draw bundles together after tests pass and release is authorized. Resend deduplication is time-limited; SMS has no equivalent guarantee here.
- Existing notification UI and cron use provider-presence status, not a live credential validity test.

## Production verification — December 4, 2026

- Resend secrets added; live notify status returned email=true, sms=false.
- Two explicitly authorized isolated organizer emails were accepted by Resend on their first attempt, with provider IDs and no errors. Owner confirmed both reached iCloud Junk.
- DMARC TXT `v=DMARC1; p=none;` verified through public DNS; subsequent Resend Insights showed a valid DMARC record and no critical warnings. Dedicated sending subdomain remains optional.
- Inbox placement is not guaranteed. Avoid repeated identical tests; owner opted to continue development rather than test another mailbox now.
- SMS sender credentials/approval and actual SMS receipt remain unverified; do not mark SMS operational. Do not replay dry runs automatically.

## Owner decision

Phone verification is removed; no paid SMS provider is required for the current release. Twilio setup above is reference only for a possible future opt-in release. Account recovery uses verified email or an explicitly attached organizer account; an old phone-only exchange needs its original private link. Do not configure SMS credentials or send verification texts.

## Wishlist nudge switch (built December 11, 2026, OFF)

Migration `20261211130000_wishlist_nudge_switch.sql` (not applied to production until the owner chooses) adds `app.feature_switches` with one row, `wishlist_nudge`, set to false. While false, nothing changes: the reminder functions queue exactly what they did before and the hourly wake-up ignores nudges.

To turn the nudge on, after applying the migration and only with the owner's go-ahead (Resend is live, so this sends real email to real members who have no wishlist): `update app.feature_switches set enabled = true where name = 'wishlist_nudge';`. Turn it off with `enabled = false`; that also cancels nudges still queued. No redeploy, no new secrets. Each person gets at most one (it is the same `wishlist_reminder` email and one-per-person rule as the organizer reminder), only if they have an email, no wishes, joined 48+ hours ago, haven't opted out, and the exchange is dated within 21 days. Test the sender first with a synthetic exchange and an owner-controlled mailbox, per the verification notes above.

Web push is not built: it needs VAPID keys (Edge Function secrets), a subscription table, a manifest and service worker, an opt-in button and a sender; on iPhone it only works for a site added to the Home Screen.
