# 0053: No setup interview

- **Status:** accepted
- **Date:** 2026-11-27
- **Area:** Notes and memory

## Context

`me.md` holds the owner's facts that stay true (see [0008](./0008-about-you.md)), and a new notes
folder starts with none of them. obrain's `brain-setup` skill asks for them in an interview, but
nothing in the app ran it, and it rewrites `AGENTS.md` and opens Obsidian.

## Decision

There is no setup interview. The welcome page asks two optional things, and the assistant learns
the rest as it goes.

- The welcome page has two optional fields: what to call the owner, and what they want help with
  first.
- The name, language and time zone start `me.md` with no model call.
- The second field is sent as the first chat.
- After that the assistant saves what it is told and searches the notes before it asks.
- obrain's `brain-setup` skill is left out of Majordome's starter notes. The npm package keeps it.

## Consequences

- Setup makes no model call for the owner's details, and both fields can be left empty.
- `me.md` starts nearly empty and fills over time, from what the owner says in chats.
- obrain used on its own still has `brain-setup`. Majordome's starter notes and the npm package
  differ on this one skill.

**Revisit if:** the app gains a way to run a setup skill that does not rewrite `AGENTS.md` or open
Obsidian.
