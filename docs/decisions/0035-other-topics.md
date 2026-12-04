# 0035: A topic knows where the others stand, and there is no central topic

- **Status:** accepted
- **Date:** 2026-11-25
- **Area:** Notes and memory

## Context

Each topic is a conversation that starts with its own folder's notes ([0016](./0016-topics.md)).
Two things had to be settled: what a conversation is told about the other topics, and where a fact
that concerns several topics goes. A central topic was considered for the second.

## Decision

Done 2026-11-25. Every conversation is given the other open topics by name, folder and where each
stands, not their notes. No central topic was added.

- The list holds up to 40 topics, one line each.
- The conversation is told to look inside a topic when the question touches it, and to name that
  topic in its answer.
- `memory.md` already is the one note every conversation starts with, so the prompt and the guide
  name it as the place for a fact that concerns several topics. (`me.md`, added 2026-11-27, holds
  a different kind of thing: see [0008](./0008-about-you.md).)
- A chat's side panel, and the phone's sheet, show "What this chat knows": the notes it starts
  with and the topics it only knows the standing of. It is read when the panel opens, so it shows
  what a conversation started now would get.

Since 2026-11-28 the topics are listed to the assistant as links (`app://topic/<id>`) and it is
asked to name the one it looked in with that link. The computer and the phone draw the link as the
topic's badge: its icon and name on its colour, opening the topic.

A long-running conversation is given its notes again on a later day. That is a decision of its
own, in [0050-notes-given-again-on-a-later-day.md](./0050-notes-given-again-on-a-later-day.md).

## Consequences

- No second shared place: it would have had to be loaded everywhere too, and would have competed
  with `memory.md`.
- Not done: a record of which topics a chat actually looked in. Providers report file reads in
  different shapes, so a list built from them would be wrong for some. The answer naming the topic
  is the record.
- The badge is not drawn by matching topic names in the text: "Work" or "Home" is too often an
  ordinary word. It depends on the assistant writing the link.

**Revisit if:** every provider reports file reads in one shape, so that a list of the topics a chat
looked in would be right for all of them.
