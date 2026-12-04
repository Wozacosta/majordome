# 0016: Topics, not chats, are the main list

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Notes and memory

**Topics.** The sidebar's main list is the owner's long-running topics ("Accounting", "Trips",
"Fitness log"), not chats. A topic is one continuing conversation tied to one folder
of the vault (an existing one or a new one); each session in it starts with that folder's notes.
Its real memory lives in the folder (e.g. a running `log.md`), so the chat can be compacted or
restarted without losing anything. Topics stay forever, in the owner's order, and never settle.
Topics are defined in the vault (`.majordome/topics.json`) so they travel with the brain.

**Recent** sits below Topics: one-off chats, which move to **Done** after 7 days. Any of them can
become a topic in one action. Each topic shows an icon (picked from its title, changeable) and the
gist of its latest message.

**First topics are suggested** once from the vault's folders; the owner accepts or skips them.

**No projects in the interface.** Majordome shows only vaults; with one vault there are no
project names or badges anywhere and new chats and topics go into it. Several vaults get a small
switcher.
