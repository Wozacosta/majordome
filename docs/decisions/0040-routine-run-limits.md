# 0040: Routines are limited by time and count, not by money

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Always-on

## Context

Routines ([0027](./0027-routines.md)) run on the owner's own AI accounts with nobody watching.
Each server uses its own provider logins. Something has to stop a run that goes on and on, and a
day that starts too many runs. A spending cap was the obvious limit, but providers don't report
cost the same way.

## Decision

Limits, not money. Two limits apply to unattended runs:

- An unattended run stops after 20 minutes of work. Time waiting for the owner doesn't count.
- A vault starts at most 20 unattended runs a day. After that, routines pause until tomorrow,
  with one notification.

Both are set in Routines and stored in `.majordome/config.json`. "Run now" is never capped.

## Consequences

- The limits mean the same thing for every AI account, since they do not depend on what a
  provider reports.
- They travel with the vault, because they are in its `.majordome/config.json`.
- A run that waits for an answer is not cut short for it.
- The owner can always start a routine by hand, even on a day when routines are paused.
- No routine is capped by what it costs.

**Changed since:** each server counts the runs it starts, in its own state folder, and days are
local, like the routines' schedules. Seen in `apps/server/src/majordome/RoutineRunLedger.ts`.
Since 2026-11-17 the assistant asks the owner on a card before it changes these limits
([0033](./0033-assistant-sets-the-app-up.md)). Seen in
`apps/server/src/majordome/settingsChanges.ts`.

**Revisit if:** the AI providers report cost the same way, so that one money limit could mean the
same thing for all of them.
