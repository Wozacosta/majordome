# 0032: Saved keys

- **Status:** accepted
- **Date:** 2026-11-25
- **Area:** Credentials and documents

**Saved keys (2026-11-25).** The owner also saves keys for the assistant itself: an API key for
a service it should read. They live in the server's encrypted key file, the one `majord secret`
writes, listed by name with what each is for and when it was last used. An agent reads the
names (`list_saved_keys`), takes one as an owner-only file read inside a single command
(`use_saved_key`), and saves one the owner hands it (`save_key`). A saved key is a standing yes:
no card, in chats and in routines, because the owner asked to stop being asked. The value never
enters the conversation or its log. Only the owner removes a key. A saved key can instead hold
a reference to an item in a secret source and is then read from the source at each use.
Bitwarden Secrets Manager is a source (`bws`, machine-account token kept as a saved key the
assistant cannot take); the Bitwarden password manager is not, since it needs a master password
an unattended server cannot type. A key may carry the last day it works, set by the owner or
told to the assistant. It is a reminder only: the key is still handed over past that day, with a
note for the owner, since only the service knows whether it really stopped. The day is typed in
Settings or said in chat, not on the secret card, which stays upstream's.

- **Several computers (2026-11-26).** Each server keeps its own keys, but the owner thinks of a
  key as theirs, not a computer's: a key saved on the Mac was invisible to the assistant on the
  always-on server, which said there were none. The app, connected to every computer, is what
  carries a key: Settings saves a pasted key on each connected computer that holds the notes,
  removes from each, and shows one list that names a computer only for a key some computer
  lacks. Servers do not exchange keys. A sealed exchange between the two linked servers was
  designed and reviewed (`age` to the other's public key over the notes link, versions and
  removal markers) and left out: it is a week of sync machinery whose gain is a computer that
  was off catching up by itself, and it would copy every key to an internet-facing server
  without the owner typing it there. Pasting again is the fallback, and the list says when it is
  needed. An empty `list_saved_keys` names the computer it looked on.
