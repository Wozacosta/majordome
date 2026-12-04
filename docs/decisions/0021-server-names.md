# 0021: "Your server" and "Majordome server", never the host's name or "cloud"

- **Status:** accepted
- **Date:** 2026-11-23
- **Area:** Servers and sync

## Context

A server the owner runs was called "Always-on server". With hosted Majordome
([0018](./0018-hosted-servers.md)) there is a second kind of server, one Majordome hosts, and
the app needs a name for each and a way to tell them apart. The settings page showed one server,
while the app can be connected to several.

## Decision

A server is named for whose it is, not for where it runs (2026-11-23).

- One the owner runs is "Your server" ("your server" in a sentence), not "Always-on server".
- One Majordome hosts is "Majordome server" ("your Majordome server"), drawn with a cloud.
- The host's name (Fly, or any other) is never shown, and nothing is called "cloud".
- A hosted server says what it is: it is created with `MAJORDOME_HOSTED=1` and reports that
  name. The app never guesses from the address.
- The image names itself "Your server", and a connection saved under the old name is shown under
  the new.

The settings page is "Your servers" (2026-11-26). It lists every server the app is connected to,
so that Others > Computers, upstream's page, can be hidden later without losing anything a
person needs.

## Consequences

- A change of host changes nothing a person sees, since the name comes from the server and not
  from its address (`hostedServerName` in `packages/shared/src/majordome.ts`).
- Nobody has to rename a server they already connected: the old name is shown as the new one.
- A server made without `MAJORDOME_HOSTED=1` reads as "Your server", whoever runs it.
- Not done: Others > Computers is still there. "Your servers" was made complete so that hiding
  it stays possible.
