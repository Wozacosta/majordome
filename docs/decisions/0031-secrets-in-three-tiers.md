# 0031: Secrets come in three tiers

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Credentials and documents

**Tier A, integration keys.** Config holds references, never values. Sources: macOS Keychain,
encrypted file, env, `exec` (Infisical, 1Password…). Values are injected when a request goes out;
the model and the file tools never see them.

**Tier B, sensitive documents.** A folder of `age`-encrypted files outside the vault. It works
on any OS, unlike a macOS encrypted disk image. One file is decrypted to a temp path after you approve, then deleted. Every
access is logged.

- Each server keeps its own documents in its state folder, encrypted to one `age` identity made
  on first use: in the Keychain on a Mac, in the server's secret store (a 0600 file) elsewhere.
  On a server the key therefore sits beside the ciphertext; the encryption keeps documents out
  of the vault, its sync and plain reads, not away from whoever controls the server.
- An agent asks by name with a reason (`request_private_document`). The request is the secret
  request card with `delivery: "private_document"`, so it is in the conversation, makes the run
  "waiting for you" in the feed, pauses the routine time limit, and sends a push. No answer in
  24 hours denies it.
- Allowed, the copy lives under the attachments folder, the one place outside the workspace
  every provider may read, in a 0700 folder; it goes when the run ends or after 15 minutes, and
  start-up clears whatever a crash left.

**Tier C, personal passwords.** Out of scope; they stay in a password manager.
