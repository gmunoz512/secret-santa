# Privacy and terms — release review

The public /privacy page is a plain-language description of the implementation, not a representation that every legal requirement is satisfied.

## Operator confirmation required before formal policy publication

- Legal operator/entity name, privacy and support contact, mailing address if required.
- Actual retention/deletion procedures for exchange data, backups, auth records, messages, delivery logs and browser storage; account closure and data-request process.
- Provider contracts, live configuration (including email/SMS delivery, hosting logs, fonts and shopping providers), jurisdictions served and minimum age.
- Applicable privacy obligations, consent and disclosure requirements, consumer rights and accessibility commitments.
- Governing law, dispute resolution, liability and any other terms appropriate to the operator.

## Proposed terms of use (draft only; not live)

Santaclo is a Christmas gift-exchange planning tool. Account registration is optional. Participants should provide accurate information, use invitation links only with people they intend to invite, and protect their own private links. Organizers must have permission to supply other people's contact details. Do not use the service for spam, harassment, unlawful activity or accessing another person's private page. Draws depend on the participant list, exclusions and organizer settings. Gift suggestions and prices are informational; purchases occur at external retailers under their own terms. Santaclo may receive Amazon affiliate commissions.

These terms need operator and legal review, including support, eligibility, service changes, termination, liability and jurisdiction, before publication.

## Release gates

- npm run verify and build pass.
- Mocked browser smoke covers both mobile and desktop without contacting production or sending messages.
- Full e2e and screenshot suite with authorized isolated test backend; review both viewport contact sheets.
- Live HTTP security headers and private route noindex/no-store verification.
- Verify live database privileges, rate limits, provider configuration, authentication and recovery before claiming production security certification.
- Backend idempotency remains an open item for an interrupted creation request.
