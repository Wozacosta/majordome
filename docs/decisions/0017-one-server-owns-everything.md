# 0017: One server owns everything, and new threads start on the notes folder's home

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Servers and sync

## Context

A second brain is a vault with its history, big files and sensitive documents. Keeping copies of
all that in step across a computer and a phone is work most people should never have to do.

The app also connects to several servers at once and lists all their threads together. A phone
only sees the always-on server, so conversations kept on the owner's computer were invisible
there.

## Decision

One server owns everything by default. The vault, its history, big files and sensitive documents
live on one Majordome server. The desktop app and the phone are windows onto it, so most people
never need sync.

- The server runs on "this computer" by default, as a background service.
- For routines that run 24/7 there is "Set up a server for me" (one button, Hetzner) or a
  terminal guide.

New threads start on the notes folder's home (2026-11-22):

- The home is the always-on server: a connected server other than the app's own that runs the
  folder's routines and whose provider is signed in. With no such server, the home is the app's
  own server.
- When the home is another server that cannot be reached, the app refuses to start a thread
  rather than split a topic's history.
- Existing threads are not moved. A topic's thread on a server that is not its home is listed
  under the topic.

## Consequences

- Most people never set up sync: there is one place where everything is, and every device shows
  it.
- The phone and the computer show the same conversations once there is an always-on server,
  because new threads are kept there.
- While the home cannot be reached, no new thread can be started in that notes folder. That is
  the price of keeping a topic's history in one place.
- Threads made before 2026-11-22, or on a server that is not the home, stay where they are. The
  app lists them under their topic instead of moving them.

**Changed since:** the refusal now has a way out. When the home cannot be reached and this
computer has its own copy of the notes and may run routines, the notice "Your server can't be
reached" offers "Use this computer", which lets this computer take the conversations and routines
over (`conversationHomeRef` in `apps/web/src/components/majordome/conversationHome.ts`). The
owner can also choose the home: "Make main" on Your servers (`CHANGELOG.md`, "You choose the
main server").

**Revisit if:** most people turn out to need their vault on more than one machine, so that sync
stops being the exception.
