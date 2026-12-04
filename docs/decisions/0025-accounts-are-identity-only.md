# 0025: Accounts are identity only

- **Status:** accepted
- **Date:** 2026-11-23
- **Area:** Servers and sync

**Accounts are identity only (2026-11-23).** A Majordome account (Clerk, on `majord.me`) is
optional on the owner's own computer and required for a hosted server. A server remembers one
account as its owner; a device signed in to it shows a 60-second token, the server checks it
against the account service's public keys, and hands back the one-time credential a pairing
link carries, so nothing downstream knows about accounts. The list of an account's servers
lives in the account's own metadata, which only its holder can write: no service of ours
keeps who owns which server, and the account service never holds a key to a server. A
browser signs in at `majord.me/open`, because the account service only signs in on its own
domain and every `*.majord.link` address is another person's server.
