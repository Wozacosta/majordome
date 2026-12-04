# 0003: obrain lives inside Majordome and follows the app

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Product

## Context

obrain was a separate project: the skills, the vault templates and the setup wizard for a notes
folder an AI agent reads. Majordome needs the same three things.

Kept apart, the two drifted. By 2026-12-01 obrain's skills wrote memory under a heading
Majordome's `memory.md` lacks, and kept to-dos in `todo.md` while the app adds to `To-dos.md`.
The cause: features changed the app's own prompts and patched obrain's text on the way in.

## Decision

Majordome absorbs obrain. obrain moves to `packages/obrain` and is still published to npm as
`obrain`. It is the one source for the skills, vault templates and setup wizard.

- Its skills follow what the app does (2026-12-01). A format the app relies on (memory lines,
  `me.md`, `To-dos.md`, a topic's `log.md`) changes in obrain first.
- The sync refuses a `me.md` whose headings differ.
- Each new version brings the built-in skills and `AGENTS.md` up to date in existing folders
  where they are still exactly as an earlier version wrote them. An edited one stays.

## Consequences

There is one copy of the skills and templates, so the app and the npm package cannot say different
things about the same file. A change to a format the app relies on now takes two steps: obrain
first, then the app. The sync fails when `me.md`'s headings differ, so that mismatch is caught
when the starter notes are synced, not in someone's notes.

A skill or `AGENTS.md` the owner edited is never updated by a new version. It keeps the owner's
text and misses later improvements.
