# 0025: Accounts are identity only

- **Status:** to confirm: a per-server sign-in key now sits in the account's metadata. The code is the rule until this is settled.
- **Date:** 2026-11-23
- **Area:** Servers and sync

## Context

A hosted server ([0018](./0018-hosted-servers.md)) has to know who owns it, and a person's other
devices need a way to find and open their servers by signing in. That called for an account. Two
things limited how it could work: the account service only signs in on its own domain, and every
`*.majord.link` address is another person's server.

## Decision

Accounts are identity only (2026-11-23). A Majordome account (Clerk, on `majord.me`) says who
someone is and nothing more. It is optional on the owner's own computer and required for a hosted
server.

- **A server remembers one account as its owner.**
- **Signing in.** A device signed in to the account shows a 60-second token. The server checks it
  against the account service's public keys and hands back the one-time credential a pairing link
  carries, so nothing downstream knows about accounts.
- **The list of an account's servers lives in the account's own metadata,** which only its holder
  can write. No service of ours keeps who owns which server.
- **The account service never holds a key to a server.**
- **A browser signs in at `majord.me/open`,** because the account service only signs in on its own
  domain and every `*.majord.link` address is another person's server.

## Consequences

- Everything after sign-in is the pairing that already existed. Sessions, permissions and the
  rest of the server need no account code.
- There is no database of ours to run, protect or leak that says who owns which server.
- A server needs no secret of the account service: it reads public keys.
- A browser cannot sign in on the server's own address. It goes through `majord.me/open` first.
- On the owner's own computer everything works with no account.

**Changed since:** a token alone no longer signs a device in. Each server makes a sign-in key
when the account is added, the app stores it beside that server in the account's list, and a
device must show it with the token, so a token shown to one server cannot be used on another of
the account's servers. A token is also accepted once only. A server that no app has added since
keys exist has no key yet and takes the token alone (`signIn` in
`apps/server/src/majordome/MajordomeAccount.ts`, `key` in
`packages/shared/src/majordomeAccount.ts`, and "Signing in with your account now needs a key only
your account holds for each server" in `CHANGELOG.md`). The list in the account's metadata
therefore now holds one value per server that the sign-in needs.

**Changed since:** on a hosted server the owner account is set when the server is made and cannot
change (`MAJORDOME_OWNER_ACCOUNT` and `fixed` in `apps/server/src/majordome/MajordomeAccount.ts`).
