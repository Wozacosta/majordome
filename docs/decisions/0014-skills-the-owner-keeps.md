# 0014: The assistant writes skills, the owner keeps them

- **Status:** accepted
- **Date:** 2026-11-22
- **Area:** Notes and memory

## Context

The assistant writes skills for itself: a way of doing something that will come back, written
down once (2026-11-22, after Hermes Agent). But a skill steers every later
run, including the unwatched ones, so a hostile page or email must not be able to plant one.

## Decision

The assistant writes skills for itself, and the owner keeps them: what the assistant writes is
used only once the owner keeps it in Settings, then Skills.

- A skill is a `SKILL.md` in the vault's `.agents/skills/`, so it travels with the brain and every
  provider reads it.
- A conversation with the owner, and nightly dreaming, may write one when a way of doing something
  will come back. Other unattended runs are not told to.
- What the assistant writes goes to `.agents/proposed-skills/`.
- The rule does not rest on the prompt: when a run ends, anything it changed under the skills
  folder is moved to the proposals and the folder is put back (`holdBackRunChanges`).
- "Stop using" moves a skill back to the proposals, so there is a way back.
- An agent can neither keep nor remove one.

## Consequences

- Proposals are files, not approval cards, because a card dies with its run and a nightly run
  cannot wait for an answer.
- A skill the assistant wrote steers nothing until the owner keeps it.

**Revisit if:** an approval card can outlive its run and be answered after an unattended run has
ended, which is what ruled cards out.
