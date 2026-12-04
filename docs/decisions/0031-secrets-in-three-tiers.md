# 0031: Secrets come in three tiers, and personal passwords are not one Majordome keeps

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Credentials and documents

## Context

An assistant that works on the owner's behalf meets three kinds of secret: keys for the services
it connects to, documents too sensitive to sit in the notes, and the owner's personal passwords.
They differ in who needs to see them and how often. One rule for all three would either show
too much to the model or ask the owner about everything.

## Decision

Secrets come in three tiers. Integration keys are injected without the model seeing them.
Sensitive documents are encrypted outside the vault and opened one at a time after the owner
approves. Personal passwords are out of scope.

**Tier A, integration keys.** Config holds references, never values. Sources: macOS Keychain,
encrypted file, env, `exec` (Infisical, 1Password…). Values are injected when a request goes out.
The model and the file tools never see them.

**Tier B, sensitive documents.** A folder of `age`-encrypted files outside the vault. It works on
any OS, unlike a macOS encrypted disk image. One file is decrypted to a temp path after you
approve, then deleted. Every access is logged.

- Each server keeps its own documents in its state folder, encrypted to one `age` identity made
  on first use: in the Keychain on a Mac, in the server's secret store (a 0600 file) elsewhere.
- An agent asks by name with a reason (`request_private_document`). The request is the secret
  request card with `delivery: "private_document"`, so it is in the conversation, makes the run
  "waiting for you" in the feed, pauses the routine time limit, and sends a push. No answer in
  24 hours denies it.
- Allowed, the copy lives under the attachments folder, the one place outside the workspace
  every provider may read, in a 0700 folder. It goes when the run ends or after 15 minutes, and
  start-up clears whatever a crash left.

**Tier C, personal passwords.** Out of scope. They stay in a password manager.

## Consequences

- A key's value never reaches the model or the file tools, so it cannot end up in a
  conversation or a note.
- A sensitive document is never in the vault, its sync or a plain read.
- On a server the key sits beside the ciphertext. The encryption keeps documents out of the
  vault, its sync and plain reads, not away from whoever controls the server.
- Each server has its own documents. A document added on one is not on another.
- A run that needs a document waits for the owner, for up to 24 hours. The wait does not use up
  the routine time limit.
- A decrypted copy exists for at most 15 minutes or until the run ends, and a crash does not
  leave one behind past the next start-up.
- A macOS encrypted disk image was left out, because it does not work on every OS.
- Majordome does not keep personal passwords.

**Changed since:** the list of sources is longer. 1Password and Bitwarden Secrets Manager are
sources of their own beside `exec`. Seen in `apps/server/src/secrets/secretProviderDefinitions.ts`.
Since 2026-11-25 the owner can also save keys for the assistant itself, which is a separate
decision: [0032](./0032-saved-keys.md).
