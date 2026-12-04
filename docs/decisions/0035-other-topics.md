# 0035: What one topic knows of the others

- **Status:** accepted
- **Date:** 2026-11-25
- **Area:** Notes and memory

**What one topic knows of the others.** Done 2026-11-25. Every conversation is given the
other open topics by name, folder and where each stands (up to 40, one line each), not
their notes, and is told to look inside one when the question touches it and to name that
topic in its answer. No central topic was added: `memory.md` already is the one note every
conversation starts with, so the prompt and the guide name it as the place for a fact that
concerns several topics. A second shared place would have had to be loaded everywhere too,
and would have competed with it. (`me.md`, added 2026-11-27, holds a different kind of
thing: see [0008](./0008-about-you.md).) A chat's side panel, and the phone's sheet, show "What
this chat knows": the notes it starts with and the topics it only knows the standing of.
It is read when the panel opens, so it shows what a conversation started now would get. A
long-running one is given the same notes again with its first message of a later day
(2026-11-25): the server compares the local day of the thread's previous message with
today, so nothing is stored. By day and not on every change, because a chat writes to the
daily note itself and would be handed its own edits back each turn; not "when the chat is
reopened", because the server does not know a chat was opened, only that a message came.
The refresh says it replaces the earlier notes and leaves out the routines guide, which
does not change. Not refreshed: a session after its provider compacts it, which nothing
reports the same way across providers. Not done: a record of which
topics a chat actually looked in. Providers report file reads in different shapes, so a
list built from them would be wrong for some; the answer naming the topic is the record.
Since 2026-11-28 the topics are listed to the assistant as links (`app://topic/<id>`) and
it is asked to name the one it looked in with that link, which the computer and the phone
draw as the topic's badge: its icon and name on its colour, opening the topic. Not done
by matching topic names in the text: "Work" or "Home" is too often an ordinary word.
