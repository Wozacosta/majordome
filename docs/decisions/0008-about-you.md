# 0008: The owner's own facts live in `me.md`

- **Status:** accepted
- **Date:** 2026-11-27
- **Area:** Notes and memory

**The owner's own facts (2026-11-27).** Name, address, phone, employer and household had no
home: an address sat in one dated memory line, exposed to the nightly merge-or-drop. They go in
`me.md` at the vault root (`me` in the config), one `- Label: value` line under fixed headings.

- It is not a section of `memory.md`: memory is dated lines the pass may merge and drop under
  a size cap; these are undated, have one home each and are never tidied away.
- Only "Me" and "Contact" are loaded into every conversation, with one sentence saying the rest
  is in the file. A note read only on demand gets forgotten and the city guessed; a note loaded
  whole sends a household's details with every routine.
- Passport, ID, tax, social security and bank account numbers are never in a note. The owner
  refused plain text in a git-synced folder, so they are saved keys, which `me.md` names.
  Saved keys were chosen over private documents because they need no approval card (a form
  filled by a routine would otherwise wait), Settings saves one on every computer, and the
  last-day reminder fits a passport. Unlike an API key, such a number has to be read to be
  typed into a form, so it reaches the model for that turn; the tools say it goes nowhere else.
- Asked for a saved ID number, the assistant read the file and wrote the number in its
  reply, which left it in the chat history (2026-11-27). `use_saved_key` now also returns the
  value masked to its first and last characters: the assistant answers with that and leaves
  the file unread, and says the whole number only when the owner has to type it themselves
  or asks for all of it.
- A run's commit subject is the chat's title, which starts as the owner's first words. A
  run could put such a number in the notes' history that way, so the subject leaves out long
  runs of digits and long unbroken strings (`withoutNumbers`).
- Named `me.md`, shown as "About you". `personal` already means life admin in many vaults,
  `profile` reads as preferences (memory's job), and "key facts" is the per-conversation list.

No setup interview. The welcome page has two optional fields, what to call the owner and
what they want help with first: the name, language and time zone start `me.md` with no model
call, and the second is sent as the first chat. After that the assistant saves what it is
told and searches the notes before it asks. A vault older than `me.md` is not left to the
owner to fill by asking: the first memory pass after the update is told, once, to start the
note from what the vault holds, and runs for that even on a night with no changed note. obrain's `brain-setup` skill is left
out of Majordome's starter notes (the npm package keeps it): nothing in the app ran it, and it
rewrites `AGENTS.md` and opens Obsidian.
