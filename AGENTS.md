# Notes for agents working on this repo

Read these first, in order: `CONTRACT.md` (architecture + security rules),
`FEATURES.md` (what exists and where), `STYLEGUIDE.md` (how it should look and read).

- Run `npm run verify` before every commit. Never bypass it; `npm run build` runs it anyway.
- Never weaken the data access rules in CONTRACT.md to fix a bug. If an RPC can't do something, add or change an RPC.
- Schema change = new migration file + guard checks still pass + `npm run smoke:api` against the live project.
- UI change = phone (390x844) and desktop (1440x900) screenshots of every main screen reviewed before calling it done (`npm run e2e` and `npm run screens`). Both layouts (bottom tabs on phone, sidebar on desktop) must keep working.
- Never send email or messages to real people from tests. The smoke tests create throwaway exchanges with fake names.
- Owner: German Munoz. He has a design background: keep the UI specific and restrained; no generic template look.
