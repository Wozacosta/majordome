# 0041: A run cannot change the files that steer later runs

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Notes and memory

## Context

The assistant writes to the vault directly, one commit per run
([0013](./0013-one-commit-per-run.md)). Some files in the vault steer every later run: the
instructions, the config that holds the routine limits and names the folders, and the agents' own
settings and skills. A run that could edit them could change its own rules.

## Decision

A run's edits to the files that steer later runs wait for the owner. When the run ends they are put
back as they were, and what the run wrote is set aside for the owner to copy back by hand.

The files are:

- the root `CLAUDE.md` and `AGENTS.md`;
- `.majordome/config.json` (it holds the routine limits and names the folders);
- anything under a `.claude/` or `.agents/skills/` folder.

What the run wrote is copied to `.agents/held-back/` under flat names.

Everything uncommitted counts as the run's. So what the owner changes through the app (the limits,
a note edited in Notes) is committed at once.

## Consequences

- There is no screen for the held-back files yet: the owner copies them back by hand.
- An edit the owner made in another editor is held back too when a run ends before the next
  autosave.
- A run that commits its own change with git is not caught.

**Changed since:** a skill a run wrote or changed under `.agents/skills/` or `.claude/skills/` no
longer goes to `.agents/held-back/`: it is moved to `.agents/proposed-skills/`, where the owner
can keep it (see [0014](./0014-skills-the-owner-keeps.md)). The other files still go to
`.agents/held-back/`, each named by its path with `/` replaced by `__` and `.txt` added, so that
nothing in that folder reads as an instruction file or a settings folder. Seen in
`holdBackRunChanges` and `steersLaterRuns` in `apps/server/src/majordome/vaultSkills.ts`.
