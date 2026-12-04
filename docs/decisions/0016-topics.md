# 0016: Topics, not chats, are the main list

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Notes and memory

## Context

The sidebar inherited from T3 Code lists chats. What the owner comes back to is long-running:
"Accounting", "Trips", "Fitness log". A chat gets compacted or restarted, so it cannot be where
such a subject keeps what it knows.

## Decision

The sidebar's main list is the owner's long-running topics, not chats. A topic is one continuing
conversation tied to one folder of the vault (an existing one or a new one).

- Each session in a topic starts with that folder's notes.
- A topic's real memory lives in the folder (e.g. a running `log.md`), so the chat can be compacted
  or restarted without losing anything.
- Topics stay forever, in the owner's order, and never settle.
- Topics are defined in the vault (`.majordome/topics.json`) so they travel with the brain.
- Each topic shows an icon (picked from its title, changeable) and the gist of its latest message.
- **First topics are suggested** once from the vault's folders; the owner accepts or skips them.

**Recent** sits below Topics: one-off chats, which move to **Done** after 7 days. Any of them can
become a topic in one action.

The interface shows no projects either: see
[0038-no-projects-in-the-interface.md](./0038-no-projects-in-the-interface.md).

## Consequences

- A topic does not depend on its chat: the folder holds what matters, so the chat can be compacted
  or restarted.
- The list of topics moves with the notes, because it is a file in the vault.
- One-off chats leave the list by themselves after 7 days; topics never do.

**Changed since:** the owner can mark a topic as finished. It leaves the list and can be brought
back from "Show finished"; its notes and chat stay (`CHANGELOG.md`, 0.10.6; stored as `finishedAt`
in `.majordome/topics.json`, see `apps/server/src/majordome/MajordomeTopics.test.ts`). Nothing
settles a topic by itself. On the iPhone the topic suggestions were removed from Today
(`CHANGELOG.md`, 0.10.85); the computer still shows them (`TopicSuggestions` in
`apps/web/src/components/majordome/MajordomeTopics.tsx`).
