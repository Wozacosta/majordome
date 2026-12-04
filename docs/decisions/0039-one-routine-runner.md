# 0039: One server runs the routines, chosen explicitly, with no automatic takeover

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Always-on

## Context

A vault can be open on several servers, for example a Mac and an always-on server. If each ran
the routines and the inbox watcher ([0027](./0027-routines.md)), every routine would run twice.
The servers share the vault through git, so anything they tell each other through it is a
commit.

## Decision

One runner, chosen explicitly. `.majordome/runner` names the server that runs routines and the
inbox watcher.

- Moving it is one button.
- If the runner is offline, the Overview says so.
- No heartbeat and no automatic takeover in v1.

## Consequences

- A routine never runs on two servers, and the owner can always see which server runs them.
- While the runner is offline, routines do not run. The owner reads that on the Overview and
  moves the runner by hand.
- A heartbeat was left out: it would commit every few minutes through git.
- Automatic takeover was left out of v1.

**Revisit if:** servers get a way to tell each other they are running that does not commit to the
vault every few minutes.
