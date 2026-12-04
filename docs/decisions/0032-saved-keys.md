# 0032: A saved key is a standing yes

- **Status:** accepted
- **Date:** 2026-11-25
- **Area:** Credentials and documents

## Context

The three tiers of secrets ([0031](./0031-secrets-in-three-tiers.md)) cover keys that are
injected into requests and documents the owner approves one at a time. The owner also wanted to
give the assistant a key to use by itself: an API key for a service it should read. Asking on a
card every time did not fit, because the owner asked to stop being asked.

## Decision

Saved keys (2026-11-25). The owner also saves keys for the assistant itself. A saved key is a
standing yes: no card, in chats and in routines. The value never enters the conversation or its
log.

**Where they live.** In the server's encrypted key file, the one `majord secret` writes. They are
listed by name, with what each is for and when it was last used.

**What an agent does with them.**

- It reads the names (`list_saved_keys`).
- It takes one as an owner-only file read inside a single command (`use_saved_key`).
- It saves one the owner hands it (`save_key`).
- It does not remove one. Only the owner removes a key.

**A reference in place of a value.** A saved key can instead hold a reference to an item in a
secret source, and is then read from the source at each use. Bitwarden Secrets Manager is a
source (`bws`, with its machine-account token kept as a saved key the assistant cannot take).
The Bitwarden password manager is not a source, since it needs a master password an unattended
server cannot type.

**The last day a key works.** A key may carry the last day it works, set by the owner or told to
the assistant. It is a reminder only: the key is still handed over past that day, with a note
for the owner, since only the service knows whether it really stopped. The day is typed in
Settings or said in chat, not on the secret card, which stays upstream's.

A key saved on one of several computers is covered in
[0051-saved-keys-on-several-computers.md](./0051-saved-keys-on-several-computers.md).

## Consequences

- A routine can use a service at night without a card waiting for the owner.
- The owner gives up the per-use question for these keys. What they keep is the list: each key's
  name, what it is for and when it was last used, and the only way to remove one.
- The value stays out of the conversation and its log, because the agent gets a file to read
  inside one command and not the value.
- A key past its last day still works as far as Majordome is concerned. The owner gets a note,
  not a refusal.
- The secret card is not changed for this, so it stays the same as upstream's.
- Keys in the Bitwarden password manager cannot be used.

**Changed since:** saved keys are no longer only API keys. `save_key` also takes a password or
one of the owner's identity or bank numbers (passport, ID card, driving licence, tax, social
security, IBAN), so they stay out of the notes. Seen in
`apps/server/src/mcp/toolkits/savedKeys/tools.ts` and `apps/server/src/majordome/meNote.ts`.

**Revisit if:** the Bitwarden password manager can be opened without a master password typed by
a person, which would let it be a source too.
