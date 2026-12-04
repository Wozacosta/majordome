# 0043: An unattended run edits notes and reads the web; the rest waits for a yes

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Always-on

## Context

Routines and the inbox watcher ([0027](./0027-routines.md)) run while nobody is watching. A run
that stops to ask about every edit never finishes. A run that may do anything can send, post or
run commands in the owner's name with nobody there to say no. "Digest my inbox" adds a second
risk: it reads files that came from outside the vault.

## Decision

Unattended runs can read and write the vault and read the web. A shell, Tier B
([0031](./0031-secrets-in-three-tiers.md)) and any outward action (sending email, posting) need
approval.

**Modes of the default routines.**

- "Start my day" and "Review my week" run in Auto: the provider approves routine actions and
  asks for risky ones. Where the provider or a policy ceiling has no Auto, they auto-accept
  edits.
- "Digest my inbox" auto-accepts edits, since it reads files from outside the vault.

**Approvals.** They go to a queue and send a push. With no answer they are denied after a
timeout (24h).

## Consequences

- In Auto the provider settles routine actions itself, so the morning and weekly routines only
  stop for the risky ones.
- The digest, which reads files from outside the vault, gets no more than edits without a yes.
- A run that needs a yes waits for it. If nobody answers within 24 hours the answer is no, so
  nothing outward happens without the owner.
- A provider without Auto, or a policy ceiling below it, gives the narrower mode, not a broader
  one.
- Time spent waiting for the owner does not count against the run's time limit
  ([0040-routine-run-limits.md](./0040-routine-run-limits.md)).

**Changed since:** "Tidy my memory" also runs in Auto, with the same fallback to auto-accept
edits: it only reads and edits notes, and Auto keeps a stray command from waiting for the owner
at night. Routines made when every routine auto-accepted edits are moved to Auto once, and only
if they are still in that old default. Seen in `apps/server/src/majordome/defaultRoutines.ts`.
Majordome's own questions (a settings change, a private document) are a card in the asking
conversation, with a push and the same 24 hours. Seen in
`apps/server/src/majordome/ownerRequestCards.ts`.
