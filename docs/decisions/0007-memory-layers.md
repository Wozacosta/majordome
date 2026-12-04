# 0007: Memory comes in layers

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Notes and memory

## Context

The assistant has to know the owner's notes, but a whole notes folder cannot go into every
conversation. A choice was needed on what each conversation starts with and what it has to look
up.

## Decision

Memory comes in layers. A small part is loaded into every conversation, a part is loaded when it
is recent or by name only, and the rest is searched.

- **Always loaded:** `CLAUDE.md` and `memory.md`. `memory.md` is size-capped; when it is full, the
  agent merges entries.
- **Always loaded, in part:** `me.md`, the owner's facts that stay true (2026-11-27; see
  [0008](./0008-about-you.md)).
- **Loaded when recent:** today's and yesterday's daily notes.
- **Loaded by name only:** the other open topics, each with the "Where things stand" lines of its
  log (2026-11-25; see [0035](./0035-other-topics.md)).
- **Searched:** everything else, through a SQLite full-text index the server rebuilds. The index
  is not in git.
- **Nightly dreaming:** a routine moves anything worth keeping into `memory.md` or project notes.

## Consequences

- What is loaded everywhere stays small, so `memory.md` needs its cap and the merging that keeps
  it under the cap.
- Anything outside the loaded layers is found only if the assistant searches for it.
- The search index is not part of the notes or their backup. The server rebuilds it from the
  notes.
- A fact reaches later conversations only once the nightly routine has moved it into `memory.md`
  or a project note, or while it is still in today's or yesterday's daily note.

**Changed since:** the static instructions are `AGENTS.md`, the same for every AI; `CLAUDE.md`
only imports it (`apps/server/src/majordome/vaultContext.ts`,
`apps/server/src/majordome/starterNotes.ts`). The cap on `memory.md` is 8,000 characters: past
that, the end of the note is not loaded (`MEMORY_CHAR_LIMIT` in
`apps/server/src/majordome/memoryPassPrompt.ts`). The nightly routine is called "Tidy my memory"
in the app (`apps/server/src/majordome/defaultRoutines.ts`).
