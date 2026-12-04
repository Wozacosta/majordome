# 0008: The owner's own facts live in `me.md`, their ID numbers in saved keys

- **Status:** accepted
- **Date:** 2026-11-27
- **Area:** Notes and memory

## Context

Name, address, phone, employer and household had no home. An address sat in one dated memory
line, exposed to the nightly merge-or-drop. The owner also refused to have passport, ID, tax,
social security and bank account numbers in plain text in a git-synced folder.

## Decision

The owner's facts that stay true go in `me.md` at the vault root (`me` in the config), one
`- Label: value` line under fixed headings. Passport, ID, tax, social security and bank account
numbers are never in a note: they are saved keys, which `me.md` names.

- **Not a section of `memory.md`.** Memory is dated lines the pass may merge and drop under a size
  cap. These facts are undated, have one home each and are never tidied away.
- **Loaded in part.** Only "Me" and "Contact" are loaded into every conversation, with one
  sentence saying the rest is in the file. A note read only on demand gets forgotten and the city
  guessed. A note loaded whole sends a household's details with every routine.
- **Numbers are saved keys.** Saved keys were chosen over private documents because they need no
  approval card (a form filled by a routine would otherwise wait), Settings saves one on every
  computer, and the last-day reminder fits a passport.
- **A saved number is answered masked.** Asked for a saved ID number, the assistant read the file
  and wrote the number in its reply, which left it in the chat history (2026-11-27).
  `use_saved_key` now also returns the value masked to its first and last characters. The
  assistant answers with that and leaves the file unread. It says the whole number only when the
  owner has to type it themselves or asks for all of it.
- **Named `me.md`, shown as "About you".** `personal` already means life admin in many vaults,
  `profile` reads as preferences (memory's job), and "key facts" is the per-conversation list.
- **An older vault fills itself.** A vault older than `me.md` is not left to the owner to fill by
  asking. The first memory pass after the update is told, once, to start the note from what the
  vault holds, and runs for that even on a night with no changed note.

How a new vault's `me.md` is started is in
[0053](./0053-no-setup-interview.md). Keeping such a number out of the notes'
history is in
[0052](./0052-commit-subjects-leave-out-numbers.md).

## Consequences

- The nightly pass cannot merge or drop an address, because it is no longer a memory line.
- A fact outside "Me" and "Contact" is read from the file when a task needs it, not known at the
  start of a conversation.
- Unlike an API key, such a number has to be read to be typed into a form, so it reaches the model
  for that turn. The tools say it goes nowhere else.
- Left out: a section of `memory.md`, loading the whole note, reading the note only on demand,
  private documents for the numbers, and the names `personal`, `profile` and "key facts".

**Revisit if:** the owner accepts these numbers in plain text in the notes folder, or private
documents stop needing an approval card.
