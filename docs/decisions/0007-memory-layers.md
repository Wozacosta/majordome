# 0007: Memory comes in layers

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Notes and memory

Memory layers:

- Always loaded: `CLAUDE.md` and `memory.md` (size-capped; when full, the agent merges entries).
- Always loaded, in part: `me.md`, the owner's facts that stay true (2026-11-27; see
  [0008](./0008-about-you.md)).
- Loaded when recent: today's and yesterday's daily notes.
- Loaded by name only: the other open topics, each with the "Where things stand" lines of its
  log (2026-11-25; see [0035](./0035-other-topics.md)).
- Searched: everything else, through a SQLite full-text index the server rebuilds. Not in git.
- Nightly dreaming: a routine moves anything worth keeping into `memory.md` or project notes.
