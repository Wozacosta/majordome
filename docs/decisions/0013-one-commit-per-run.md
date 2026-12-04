# 0013: The assistant writes to the notes directly, one commit per run

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Notes and memory

## Context

The assistant changes the owner's notes, in conversations and in runs nobody watches. The owner
has to be able to see what each run changed and to take it back, without setting anything up.

## Decision

The agent writes to the vault directly, and each run ends as one git commit, with the diff in the
feed.

- **History is a local git repo, created silently.** No remote and no account by default.
- "Undo what the agent did" is a button.
- Everything uncommitted when a run ends counts as the run's.

A run's edits to the files that steer later runs are not committed: they wait for the owner. That
is a decision of its own, in
[0041-runs-cannot-change-what-steers-them.md](./0041-runs-cannot-change-what-steers-them.md).

## Consequences

- The assistant's edits need no approval step: the owner reads the diff afterwards and undoes the
  run if it was wrong.
- Because everything uncommitted counts as the run's, what the owner changes through the app (the
  limits, a note edited in Notes) is committed at once, so that it is not taken for a run's work.
- A run that commits its own change with git falls outside the one commit Majordome makes for it.
