# Majordome decisions

Why Majordome is built the way it is: one file per decision, numbered in the order they were
written down. The code says what the app does; these say why, and what was considered and left
out.

## Adding one

- Copy [0000-template.md](./0000-template.md) to the next free number, with a short name:
  `0057-what-it-decides.md`. If another change took the number first, take the next one.
- Give it an `Area` from the list below, or a new one, then run
  `node scripts/check-docs-map.mjs --write`: it rewrites the list. The same check refuses two
  decisions with one number.
- A decision that changes keeps its file: rewrite the text and add the date of the change
  to its `Date` line (`2026-11-15, changed 2026-12-05`). When a
  new decision replaces an old one, write the new file and set the old one's status to
  `superseded by` with a link.
- When the code and a decision disagree and nobody has settled which is right, the code is the
  rule: set the status to `to confirm:` with what the code does differently. The list marks it.
- Invented people and data only, as everywhere in this repository.

Decisions 0001 to 0056 were one page until 2026-12-04; a `**Changed since:**` paragraph in one says
what the code does differently today. [historical/](./historical/) holds the build order and what was found in
T3 Code at the start: records, not decisions.

## The decisions

<!-- decisions:start (written by scripts/check-docs-map.mjs --write) -->

### Product

- [0001: Majordome is the name, `majord` its always-on process](./0001-name-and-brand.md)
- [0002: A hard fork of T3 Code that adds and does not edit](./0002-hard-fork-of-t3-code.md)
- [0003: obrain lives inside Majordome and follows the app](./0003-obrain-is-part-of-majordome.md)
- [0004: Every AI provider works, and works the same](./0004-every-ai-provider.md)
- [0005: Plain words, for people who are not technical](./0005-plain-words.md)
- [0048: Mac, iPhone and Android first; Linux and Windows after](./0048-where-it-ships-first.md)

### Notes and memory

- [0006: Obsidian is optional and any notes folder works](./0006-obsidian-is-optional.md)
- [0007: Memory comes in layers](./0007-memory-layers.md)
- [0008: The owner's own facts live in `me.md`, their ID numbers in saved keys](./0008-about-you.md)
- [0009: New notes welcome their owner once](./0009-welcome-once.md)
- [0012: A topic's documents live in its folder, in git](./0012-topic-documents.md)
- [0013: The assistant writes to the notes directly, one commit per run](./0013-one-commit-per-run.md)
- [0014: The assistant writes skills, the owner keeps them](./0014-skills-the-owner-keeps.md)
- [0015: What the assistant has is given and drawn by the server](./0015-what-the-assistant-has.md)
- [0016: Topics, not chats, are the main list](./0016-topics.md)
- [0035: A topic knows where the others stand, and there is no central topic](./0035-other-topics.md)
- [0038: No projects in the interface, only vaults](./0038-no-projects-in-the-interface.md)
- [0041: A run cannot change the files that steer later runs](./0041-runs-cannot-change-what-steers-them.md)
- [0050: A long-running chat is given its notes again on a later day](./0050-notes-given-again-on-a-later-day.md)
- [0052: A run's commit subject leaves out long numbers](./0052-commit-subjects-leave-out-numbers.md)
- [0053: No setup interview](./0053-no-setup-interview.md)

### Phone

- [0010: The phone opens on the topics, not on Today](./0010-phone-opens-on-topics.md)
- [0011: Settings on the phone leads with state and can be talked to](./0011-phone-settings.md)
- [0024: The phone reaches the server at a public address](./0024-phone-access.md)
- [0026: Only five kinds of notification](./0026-notifications.md)
- [0034: A native phone app, built on upstream's and not rewritten](./0034-phone-apps.md)
- [0055: Push for the phone apps goes through the address broker](./0055-phone-push-through-broker.md)

### Servers and sync

- [0017: One server owns everything, and new threads start on the notes folder's home](./0017-one-server-owns-everything.md)
- [0018: Hosted Majordome: one machine per person, with their own AI account](./0018-hosted-servers.md)
- [0019: A hosted server is paid three ways, kept as one record](./0019-paying-for-a-hosted-server.md)
- [0020: A paid server offers only Claude and Mistral](./0020-hosted-ais.md)
- [0021: "Your server" and "Majordome server", never the host's name or "cloud"](./0021-server-names.md)
- [0022: Two machines stay in step directly, with no forge](./0022-machines-in-step.md)
- [0023: Back up my brain: GitHub or an encrypted folder](./0023-backup.md)
- [0025: Accounts are identity only](./0025-accounts-are-identity-only.md)
- [0029: A server set up from the app with one button](./0029-server-from-the-app.md)
- [0030: Each conversation has one owner server](./0030-conversation-ownership.md)
- [0037: A note changed on two machines keeps both versions as files](./0037-keep-both-versions.md)
- [0042: A server updates itself from a timer on the host](./0042-server-updates-itself.md)
- [0044: The owner's own edits are committed every 5 minutes as "Your edits"](./0044-your-edits-are-saved.md)
- [0045: The address broker makes hosted servers](./0045-broker-makes-hosted-servers.md)
- [0046: Fly.io first for hosted servers, and no single host](./0046-hosted-server-host.md)
- [0047: One package, one container image, wherever the server runs](./0047-one-container-image.md)
- [0056: No hosted server keeps a pasted Claude token](./0056-no-pasted-claude-token-on-hosted.md)

### Always-on

- [0027: Four default routines and an inbox watcher, in the app only](./0027-routines.md)
- [0028: The feed, Undo this and the Overview](./0028-feed-and-undo.md)
- [0033: The assistant sets the app up too, one sorted change at a time](./0033-assistant-sets-the-app-up.md)
- [0039: One server runs the routines, chosen explicitly, with no automatic takeover](./0039-one-routine-runner.md)
- [0040: Routines are limited by time and count, not by money](./0040-routine-run-limits.md)
- [0043: An unattended run edits notes and reads the web; the rest waits for a yes](./0043-unattended-run-permissions.md)

### Credentials and documents

- [0031: Secrets come in three tiers, and personal passwords are not one Majordome keeps](./0031-secrets-in-three-tiers.md)
- [0032: A saved key is a standing yes](./0032-saved-keys.md)
- [0051: The app carries a saved key to each computer; servers do not exchange keys](./0051-saved-keys-on-several-computers.md)

### AI accounts

- [0036: Three model levels, not a model list](./0036-model-levels.md)
- [0049: The table of model levels is data, changed with a push](./0049-model-level-table-is-data.md)
- [0054: An AI is named by the plan its owner pays for](./0054-ais-named-by-plan.md)

<!-- decisions:end -->

### Historical

- [Milestones](./historical/milestones.md)
- [Already in upstream](./historical/already-in-upstream.md)
