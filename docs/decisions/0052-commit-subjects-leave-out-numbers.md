# 0052: A run's commit subject leaves out long numbers

- **Status:** accepted
- **Date:** 2026-11-27
- **Area:** Notes and memory

## Context

A run's commit subject is the chat's title, which starts as the owner's first words. Passport, ID,
tax, social security and bank account numbers are kept out of the notes (see
[0008](./0008-about-you.md)), but a run could put such a number in the notes' history that way.

## Decision

The commit subject leaves out long runs of digits and long unbroken strings (`withoutNumbers`).

## Consequences

- A number the owner types as the first words of a chat does not reach the notes' history through
  the commit subject.
- What is left out shows as "…" in the subject
  (`apps/server/src/majordome/VaultCommitReactor.ts`), so a subject can lose the words that said
  what the chat was about.
