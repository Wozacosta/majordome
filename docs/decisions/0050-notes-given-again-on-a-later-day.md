# 0050: A long-running chat is given its notes again on a later day

- **Status:** accepted
- **Date:** 2026-11-25
- **Area:** Notes and memory

## Context

A conversation is given its notes when it starts: `memory.md`, the daily notes, and where the
other topics stand ([0035](./0035-other-topics.md)). A topic is one continuing conversation, so
without more it would keep the notes of the day it began. "What this chat knows" is read when the
panel opens, so it shows what a conversation started now would get, which a long-running one no
longer had.

## Decision

A long-running conversation is given the same notes again with its first message of a later day
(2026-11-25).

- The server compares the local day of the thread's previous message with today, so nothing is
  stored.
- The refresh says it replaces the earlier notes.
- It leaves out the routines guide, which does not change.

## Consequences

- By day and not on every change, because a chat writes to the daily note itself and would be
  handed its own edits back each turn.
- Not "when the chat is reopened", because the server does not know a chat was opened, only that a
  message came.
- Not refreshed: a session after its provider compacts it, which nothing reports the same way
  across providers.

**Changed since:** the list of topics is no longer told again by day only. When a topic was made,
renamed or finished since the conversation's last message, the conversation is told the new list
with its next message, the same day (`CHANGELOG.md`, 0.10.56; `readTopicsChange` in
`apps/server/src/majordome/vaultContext.ts`, called from
`apps/server/src/orchestration-v2/ProviderTurnStartService.ts`). The other notes are still given
again by day (`notesAreFromAnEarlierDay` in the same file).

**Revisit if:** providers report a compaction the same way, so that the notes can be given again
after one.
