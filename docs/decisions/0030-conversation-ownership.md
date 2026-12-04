# 0030: Each conversation has one owner server

- **Status:** to confirm: read-only copies, the hand-off of ownership and the `brain-sessions` repo were never built. The code is the rule until this is settled.
- **Date:** 2026-11-15
- **Area:** Servers and sync

## Context

With more than one server, a conversation (a thread, its session and its event log) could be
written from two places, and the owner may want to read or continue it on a server other than the
one that recorded it. The design for sessions had to say who writes a thread's log, how a thread
continues elsewhere, and what may leave the server that recorded it.

## Decision

Each thread has one owner server, and only the owner writes to its event log.

As designed for sessions:

- Every other server keeps a read-only copy.
- To continue a thread elsewhere, ownership is handed off and the new server starts a fresh
  provider session from the transcript.
- Logs travel through a separate `brain-sessions` git repo, `age`-encrypted, pushed after every
  turn.
- Before an event leaves the server that recorded it, secrets are removed, Tier B content is
  replaced by a placeholder, and large tool output is summarized.

## Consequences

- With one writer per thread, two servers never write to the same event log.
- Continuing elsewhere loses the provider's own session: the new server starts a fresh one from
  the transcript.
- Dropped unless asked for: copies on other servers and the `brain-sessions` repo. The app already
  lists every server's conversations together. See M7 in the
  [milestones](./historical/milestones.md), which also notes that a conversation can be handed to
  another server.

**Changed since:** nothing in the code keeps a read-only copy of another server's thread, and
there is no `brain-sessions` repo. Each server holds its own conversations and the app lists them
together. The one hand-over that exists is for a topic's conversation: once the notes have an
always-on server, the app reads the conversation's words on the computer, the server adopts them
as that topic's conversation (a new thread there, with its history), and the copy left behind is
archived. Pictures and files are not moved
(`apps/web/src/components/majordome/moveTopicConversation.ts`, `adoptConversation` in `apps/server/src/majordome/MajordomeTopics.ts`, and "Your topic
conversations follow you to your server" in `CHANGELOG.md`).

**Revisit if:** someone asks to have a conversation on a server that did not record it, and the
app's list of every server's conversations no longer covers the need.
