# 0030: Each conversation has one owner server

- **Status:** accepted
- **Date:** 2026-11-15, changed 2026-12-05
- **Area:** Servers and sync

## Context

With more than one server, a conversation (a thread, its session and its event log) could be
written from two places, and the owner may want to read or continue it on a server other than the
one that recorded it. The design for sessions had to say who writes a thread's log, how a thread
continues elsewhere, and what may leave the server that recorded it.

## Decision

Each thread has one owner server, and only the owner writes to its event log.

- Each server holds its own conversations and no copy of another server's. The app lists every
  server's conversations together.
- One hand-over exists, for a topic's conversation: once the notes have an always-on server, the
  app reads the conversation's words on the computer, the server adopts them as that topic's
  conversation (a new thread there, with its history), and the copy left behind is archived.
  Pictures and files are not moved (`apps/web/src/components/majordome/moveTopicConversation.ts`,
  `adoptConversation` in `apps/server/src/majordome/MajordomeTopics.ts`, and "Your topic
  conversations follow you to your server" in `CHANGELOG.md`).

Designed on 2026-11-15 and never built, dropped on 2026-12-05:

- A read-only copy of every thread on every other server.
- Handing a thread's ownership to another server, which would start a fresh provider session from
  the transcript.
- Logs travelling through a separate `brain-sessions` git repo, `age`-encrypted, pushed after
  every turn.
- Cleaning an event before it leaves the server that recorded it: secrets removed, Tier B content
  replaced by a placeholder, large tool output summarized.

## Consequences

- With one writer per thread, two servers never write to the same event log.
- A conversation stays where it was recorded. To read it, that server has to be reachable; a
  server that is gone takes its conversations with it.
- A moved topic conversation loses the provider's own session: the server starts a fresh one from
  the words.
- No conversation text leaves a server for a git repo, so there is nothing to clean or encrypt on
  the way out.
- See M7 in the [milestones](./historical/milestones.md) for when this was first set aside.

**Revisit if:** someone asks to have a conversation on a server that did not record it, and the
app's list of every server's conversations no longer covers the need.
