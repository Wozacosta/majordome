# 0046: Fly.io first for hosted servers, and no single host

- **Status:** accepted
- **Date:** 2026-11-23
- **Area:** Servers and sync

## Context

Hosted Majordome ([0018](./0018-hosted-servers.md)) needs a host for one machine per person. In
2026 Hetzner rationed new cloud servers, and every host raised prices as memory got dearer.
Depending on one host was a risk for both supply and price.

## Decision

Hosted servers run on Fly.io first, always on, with UpCloud as the fallback (2026-11-23). There
is no single host: creating a server goes behind one small interface, so a host can be added or
swapped.

- The interface covers what is on offer and its price, create with a start-up script, status,
  and delete, with Hetzner, already built, as the first of several.
- The start-up script and everything after it (pairing, copying notes, moving routines) do not
  depend on the host.

The AWS shape, if the price needs it: the same image, one container and encrypted volume per
user, an HTTPS address per user instead of Tailscale, and machines that sleep and wake for
routines and when the owner opens the app, to keep the price low.

## Consequences

- A host that rations servers or raises its price can be replaced without touching pairing,
  copying notes or moving routines.
- Each host is one more implementation to write and to test against a real account.
- Always-on machines cost more than ones that sleep. Sleeping machines were left for the AWS
  shape, to be built only if the price needs it.

Not done: UpCloud and the AWS shape are not built. The broker's interface (`HostClient` in
`infra/broker/src/hosting.ts`) has one implementation, Fly.io (`infra/broker/src/fly.ts`). On
the app's side, "Set up a server for me" calls Hetzner directly
(`apps/server/src/majordome/MajordomeServerMove.ts`, `hetznerApi.ts`), with no interface between
that a second host could fill.

**Revisit if:** Fly.io rations machines or raises its price, which is the case for the fallback,
or the price of an always-on machine has to come down, which is the case for the AWS shape.
