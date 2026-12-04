# 0012: A topic's documents live in its folder, in git

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Notes and memory

## Context

A topic comes with documents that are not notes: a bill, a lease scan. A choice was needed on
where they are kept, given that git keeps a copy of every file in its history and backups send
that history.

## Decision

A topic's documents live in its folder, in git like notes, up to 25 MB each, with no git-lfs and
no gitignore. The reasons: one place to look, one backup, and the agent reads them like any file.

- Anything that is not Markdown in the folder is a "file". The Files card in the topic's
  conversation lists them.
- The card warns once history passes about 1 GB.
- Nightly folder and Drive copies are kept 5 deep, not 14.
- Sensitive ones go to Tier B instead ("Keep private"), linked to the topic but outside the vault.
- Larger files still stay in your file store, and notes link to them.

## Consequences

The costs are accepted:

- About twice the disk: the working file plus its copy in history.
- Deleting a file frees nothing.
- Backups grow. That is why the card warns at about 1 GB and why nightly copies are kept 5 deep.

Left out: git-lfs and a gitignore for these files.

**Revisit if:** notes folders regularly pass about 1 GB of history, so that disk use or backup
time becomes a problem.
