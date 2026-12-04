# 0045: The address broker makes hosted servers

- **Status:** accepted
- **Date:** 2026-11-23
- **Area:** Servers and sync

## Context

Hosted Majordome ([0018](./0018-hosted-servers.md)) needs something that creates a machine for a
person and hands it to them as its owner. Majordome runs one service of its own, the address
broker, and it already holds secrets.

## Decision

The address broker makes hosted servers, since it is the one service Majordome runs and already
holds secrets. No second service is added for it.

- A person opens a page with an invite code and lands on their server, paired as its owner with
  the same one-time setup secret "Set up a server for me" uses.
- The page (`majord.me/start`) asks for a Majordome account first. The server starts with that
  account as its owner, so a customer who loses every paired device signs in again.
- Making a server sits behind a small interface (create, delete, address) with Fly.io as the
  first host ([0046-hosted-server-host.md](./0046-hosted-server-host.md)).

## Consequences

- Majordome still runs one service. The broker now also holds what it takes to create and delete
  servers at the host.
- Pairing works the way it already did for a server set up from the app, so the server needs no
  second way to meet its owner.
- A hosted server always has an account as its owner, where an account is otherwise optional.

**Changed since:** the interface has grown past create, delete and address. `HostClient` in
`infra/broker/src/hosting.ts` also says whether the machine is switched on, updates it to a new
image, and stops and starts it. An invite code is no longer the only way in: the same page also
takes payment ([0019](./0019-paying-for-a-hosted-server.md)).

**Revisit if:** Majordome comes to run a second service of its own, so the broker is no longer
the only place that could hold these secrets.
