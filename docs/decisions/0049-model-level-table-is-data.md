# 0049: The table of model levels is data, changed with a push

- **Status:** accepted
- **Date:** 2026-11-25
- **Area:** AI accounts

## Context

[0036](./0036-model-levels.md) gives each kind of AI account a model for Quick, Everyday and
Powerful. Makers add and retire models, so that table goes out of date. Kept only in the code, a
change to it would need a release of every app and server.

## Decision

The table is data, and a change to it needs a push, not a release (2026-11-25).

- The table is `majordome-model-levels.json`, beside the code that ships the same copy.
- A server downloads it from the repository's `main` once an hour. It keeps the download only when
  it is well formed and its date is newer.
- The server sends its table to the apps with the rest of its settings, so the computer, the phone
  and the server agree.
- A weekly GitHub job compares the table with T3 Code's list of current models. It opens an issue
  when a current model is at no level or a level has no current model. It changes nothing itself.

## Consequences

A new or retired model is followed within the hour of a push, with no update of the app. The table
exists twice, in the JSON file and in the code, and the two must stay the same.

Which model a level means stays a person's choice: the weekly job only reports.

Cursor, Kiro and Grok Build are not in T3 Code's list and are checked by hand.
