# 0051: The app carries a saved key to each computer; servers do not exchange keys

- **Status:** accepted
- **Date:** 2026-11-26
- **Area:** Credentials and documents

## Context

Each server keeps its own saved keys ([0032](./0032-saved-keys.md)). But the owner thinks of a
key as theirs, not a computer's. A key saved on the Mac was invisible to the assistant on the
always-on server, which said there were none.

## Decision

Several computers (2026-11-26). The app, connected to every computer, is what carries a key.
Servers do not exchange keys.

- Settings saves a pasted key on each connected computer that holds the notes.
- Settings removes a key from each of them.
- Settings shows one list, which names a computer only for a key some computer lacks.
- An empty `list_saved_keys` names the computer it looked on.

## Consequences

- The owner sees one list of keys, and a key saved while every computer is connected is on all
  of them.
- A computer that was off when a key was saved does not catch up by itself. Pasting again is the
  fallback, and the list says when it is needed.
- A key reaches a computer only when the owner types it into an app connected to that computer.

A sealed exchange between the two linked servers was designed and reviewed: `age` to the other's
public key over the notes link, with versions and removal markers. It was left out. It is a week
of sync machinery whose gain is a computer that was off catching up by itself, and it would copy
every key to an internet-facing server without the owner typing it there.

**Revisit if:** computers that were off miss keys often enough that pasting again is a real
burden, and the owner accepts every key being copied to an internet-facing server.
