# 0037: A note changed on two machines keeps both versions as files

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Servers and sync

## Context

Notes are kept in step between two machines, and with a git remote
([0022](./0022-machines-in-step.md)). The same note can change in two places before they next
exchange. Git's own answer is a conflict that someone has to settle, or a branch to choose from.

## Decision

A note changed on two machines keeps both versions as files, the way Dropbox and iCloud do. No
conflict branches.

- What arrived keeps the name.
- This machine's version sits beside it as `name (version from <machine>, <date>).md`.
- Syncing carries on.
- An edit wins over a delete.
- Majordome never force-pushes.

## Consequences

- Syncing never waits on the owner.
- Choosing between branches is a git idea. Two files are something anyone can read, and the
  assistant can combine them.
- The vault can hold pairs of files until someone, or the assistant, combines them.
- Left out: conflict branches.
