# 0013: The assistant writes to the notes directly, one commit per run

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Notes and memory

The agent writes to the vault directly, one git commit per run, with the diff in the feed.
A run's edits to the files that steer later runs wait for the owner: the root `CLAUDE.md` and
`AGENTS.md`, `.majordome/config.json` (it holds the routine limits and names the folders),
and anything under a `.claude/` or `.agents/skills/` folder. When a run ends they are put back
as they were and what the run wrote is copied to `.agents/held-back/` under flat names, for the
owner to copy back by hand; there is no screen for it yet. Everything uncommitted counts as the
run's, so what the owner changes through the app (the limits, a note edited in Notes) is
committed at once, and an edit made in another editor is held back too when a run ends before
the next autosave. A run that commits its own change with git is not caught.

**History is a local git repo, created silently.** No remote and no account by default. "Undo
what the agent did" is a button.
