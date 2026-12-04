# Invented details only

**Open this when** you write an example, a test, a fixture, an eval, a scenario, a doc, site copy
or a commit message.

This repository is public. All of those use invented people and data (Ana Costa, example.com, a
made-up date), never anything from the owner's notes, screenshots or chats: no names, places,
folders, dates, ID or account numbers, health or money details, not even masked or partial.

- When a real case becomes a test, rewrite every detail first.
- The pre-commit and commit-msg hooks and the "Private terms" check refuse the owner's known
  details. The list lives outside the repo, in `~/.majordome/private-terms.txt` and the
  `MAJORDOME_PRIVATE_TERMS` secret.
- Never skip the hooks (`--no-verify`, `core.hooksPath`).
- When the owner shares a new detail, add it to that list.
