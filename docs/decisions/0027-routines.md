# 0027: Four default routines and an inbox watcher, in the app only

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Always-on

## Context

An always-on server is only useful if it does things while the owner is away. The first version
had to say what runs unattended, how it is started, and where its results are seen. T3 Code
already had scheduled tasks to build on, and the Majordome app already had a feed
([0028](./0028-feed-and-undo.md)).

## Decision

v1 has routines and an inbox watcher, and both post to the feed. The Majordome app is the main
way in. Telegram, email and other channels come in v2.

**Default routines.** Four are created when a vault is opened. They are on by default and can be
edited in a Routines screen:

- "Start my day", daily at 8:00.
- "Review my week", Sundays at 18:00.
- "Digest my inbox", when files land in the inbox.
- "Tidy my memory", nightly at 3:30.

They are built on T3's scheduled tasks, with a turn cap each.

**Made by talking.** Routines and one-time reminders are created and changed by talking to the
assistant, beside the list on the Routines screen. The scheduled-task form is T3 mode only.

**Inbox watcher.** It waits for 2 minutes without new files, then starts one run for the batch.

Three decisions that were written with this one have their own files:

- What a routine may do without the owner, and what happens to a question nobody answers:
  [0043-unattended-run-permissions.md](./0043-unattended-run-permissions.md).
- How long and how often routines run:
  [0040-routine-run-limits.md](./0040-routine-run-limits.md).
- Which server runs them: [0039-one-routine-runner.md](./0039-one-routine-runner.md).

## Consequences

- A new vault has its routines without any setup, and the owner can edit each of them.
- The owner has one place to look for what ran, the feed, and one place to change it, the
  Routines screen or a conversation.
- Nothing reaches the owner outside the app in v1. Telegram, email and other channels are left
  for v2.
- The owner of a Majordome vault does not see T3 Code's scheduled-task form. That form stays for
  T3 mode.
- Files that arrive one after another are digested together, at the price of a 2 minute wait
  after the last one.

**Changed since:** "Digest my inbox" is stored as a scheduled task whose schedule is off. It
still runs when files land. Turning its schedule on also digests the inbox every evening at
20:00. A ledger in the server's state folder records that a vault got its defaults, so a
routine the owner deletes stays deleted. Seen in `apps/server/src/majordome/defaultRoutines.ts`.
