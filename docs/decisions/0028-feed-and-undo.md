# 0028: The feed, Undo this and the Overview

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Always-on

## Context

Routines and conversations change the owner's notes while the owner is not looking
([0027](./0027-routines.md)). The owner needs to see what ran and what it changed, to take one
run back when it got something wrong, and to see whether the whole setup is healthy. Every run
is one commit in the vault ([0013](./0013-one-commit-per-run.md)), which is what makes a run
something that can be shown and reverted.

## Decision

Three things answer this: a feed of runs, an **Undo this** on each run, and an Overview screen.

**Feed.** One screen, newest first. For each routine or thread run it shows:

- its status: done, failed, or waiting for you;
- the start of the agent's reply;
- the notes it changed;
- **Undo this**.

**Undo this.** It reverts that run's commit as a new commit ("Undo: …"), never rewriting
history. If later changes touched the same lines, it stops, says so, and leaves the vault
untouched.

**Overview.** The Overview screen shows servers, the runner, sync state, schedules, which secrets
resolve, the Tier B access log and index health.

## Consequences

- An undo is itself a commit on top of the vault, so history only ever grows.
- An undo that would collide with later changes is refused, not merged by guesswork, and the
  vault stays as it was.
- Undo takes back a whole run, since it reverts that run's commit.
- The owner has one screen for what ran, the feed, and one for whether the setup is healthy, the
  Overview.
