# 0044: The owner's own edits are committed every 5 minutes as "Your edits"

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Servers and sync

## Context

The notes are a git repository. What the assistant writes is committed, but the owner also edits
the notes by hand. Those edits have to be in the history to be backed up
([0023](./0023-backup.md)) or sent to another machine ([0022](./0022-machines-in-step.md)).

## Decision

Your edits are saved too. Every 5 minutes Majordome commits the owner's own edits as "Your
edits", authored by the owner, after a gitleaks check.

It replaces `brain-sync`.

## Consequences

- The owner never has to commit anything. Their edits show in the history under their own name,
  apart from what the assistant wrote.
- Edits reach the backup and the other machine up to 5 minutes after they are made.
- A secret found by the check stops the commit, so it does not enter the history.
- `brain-sync` is no longer needed.
