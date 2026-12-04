# Majordome decisions

Why Majordome is built the way it is: one file per decision, numbered in the order they were
written down. The code says what the app does; these say why, and what was considered and left
out.

## Adding one

- Copy [0000-template.md](./0000-template.md) to the next free number, with a short name:
  `0037-what-it-decides.md`. If another change took the number first, take the next one.
- Give it an `Area` from the list below, or a new one, then run
  `node scripts/check-docs-map.mjs --write`: it rewrites the list. The same check refuses two
  decisions with one number.
- A decision that changes keeps its file: rewrite the text and add the date of the change. When a
  new decision replaces an old one, write the new file and set the old one's status to
  `superseded by` with a link.
- Invented people and data only, as everywhere in this repository.

Decisions 0001 to 0036 were one page until 2026-12-04 and keep its running prose instead of the
template's three headings. [historical/](./historical/) holds the build order and what was found in
T3 Code at the start: records, not decisions.

## The decisions

<!-- decisions:start (written by scripts/check-docs-map.mjs --write) -->

### Product

- [0001: Majordome is the name, `majord` its always-on process](./0001-name-and-brand.md)
- [0002: A hard fork of T3 Code that adds and does not edit](./0002-hard-fork-of-t3-code.md)
- [0003: obrain lives inside Majordome and follows the app](./0003-obrain-is-part-of-majordome.md)
- [0004: Every AI provider works, and works the same](./0004-every-ai-provider.md)
- [0005: Plain words, for people who are not technical](./0005-plain-words.md)

### Notes and memory

- [0006: Obsidian is optional and any notes folder works](./0006-obsidian-is-optional.md)
- [0007: Memory comes in layers](./0007-memory-layers.md)
- [0008: The owner's own facts live in `me.md`](./0008-about-you.md)
- [0009: New notes welcome their owner once](./0009-welcome-once.md)
- [0012: A topic's documents live in its folder, in git](./0012-topic-documents.md)
- [0013: The assistant writes to the notes directly, one commit per run](./0013-one-commit-per-run.md)
- [0014: The assistant writes skills, the owner keeps them](./0014-skills-the-owner-keeps.md)
- [0015: What the assistant has, drawn on request](./0015-what-the-assistant-has.md)
- [0016: Topics, not chats, are the main list](./0016-topics.md)
- [0035: What one topic knows of the others](./0035-other-topics.md)

### Phone

- [0010: The phone opens on the topics](./0010-phone-opens-on-topics.md)
- [0011: Settings on the phone leads with state and can be talked to](./0011-phone-settings.md)
- [0024: The phone reaches the server at a public address](./0024-phone-access.md)
- [0026: Four kinds of notification; the phone apps' go through the address broker](./0026-notifications.md)
- [0034: Native phone apps, built on upstream's](./0034-phone-apps.md)

### Servers and sync

- [0017: One server owns everything](./0017-one-server-owns-everything.md)
- [0018: Hosted Majordome: one machine per person, with their own AI account](./0018-hosted-servers.md)
- [0019: How a hosted server is paid for](./0019-paying-for-a-hosted-server.md)
- [0020: Which AIs a hosted server offers](./0020-hosted-ais.md)
- [0021: What a server is called](./0021-server-names.md)
- [0022: Two machines stay in step directly, with no forge](./0022-machines-in-step.md)
- [0023: Back up my brain: GitHub or an encrypted folder](./0023-backup.md)
- [0025: Accounts are identity only](./0025-accounts-are-identity-only.md)
- [0029: A server set up from the app with one button](./0029-server-from-the-app.md)
- [0030: Each conversation has one owner server](./0030-conversation-ownership.md)

### Always-on

- [0027: Routines, the inbox watcher and their limits](./0027-routines.md)
- [0028: The feed, Undo this and the Overview](./0028-feed-and-undo.md)
- [0033: The assistant sets the app up too](./0033-assistant-sets-the-app-up.md)

### Credentials and documents

- [0031: Secrets come in three tiers](./0031-secrets-in-three-tiers.md)
- [0032: Saved keys](./0032-saved-keys.md)

### AI accounts

- [0036: Three model levels, not a model list](./0036-model-levels.md)

<!-- decisions:end -->

### Historical

- [Milestones](./historical/milestones.md)
- [Already in upstream](./historical/already-in-upstream.md)
