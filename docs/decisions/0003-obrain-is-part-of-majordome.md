# 0003: obrain lives inside Majordome and follows the app

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Product

Majordome absorbs obrain. obrain moves to `packages/obrain` and is still published to npm as
`obrain`. It is the one source for the skills, vault templates and setup wizard.

- Its skills follow what the app does (2026-12-01). They had drifted: they wrote memory under a
  heading Majordome's `memory.md` lacks and kept to-dos in `todo.md` while the app adds to
  `To-dos.md`, because features changed the app's own prompts and patched obrain's text on the
  way in. So a format the app relies on (memory lines, `me.md`, `To-dos.md`, a topic's
  `log.md`) changes in obrain first, and the sync refuses a `me.md` whose headings differ.
- Each new version brings the built-in skills and `AGENTS.md` up to date in existing folders
  where they are still exactly as an earlier version wrote them; an edited one stays.
