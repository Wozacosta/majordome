# 0018: Hosted Majordome: one machine per person, with their own AI account

- **Status:** accepted
- **Date:** 2026-11-23
- **Area:** Servers and sync

## Context

A Majordome server ran on the owner's Mac or on a server the owner rents. Both ask the owner to
keep a machine running. The same server can also run on a per-user cloud machine, because there
is one package and one container image
([0047-one-container-image.md](./0047-one-container-image.md)). Hosted Majordome was named the
next piece of work on 2026-11-23.

Selling a hosted server raised the question of what the price covers, and whose AI runs on it.

## Decision

Majordome hosts a server for a person: one isolated machine per user, paid, offered as a choice
at install beside "this computer" and "your own server". The customer signs their own AI account
in on that server and pays Majordome for the server only: no AI in the price, no API key, no
metering.

- To start (2026-11-23), the account was the customer's own Claude plan, signed in with the
  sign-in from the app that existed already.
- Since 2026-11-28 the plan can also be ChatGPT or Gemini. Set-up offers the three on the
  computer and the phone, and any one signed in is enough.
- Since 2026-11-29 Mistral is the fourth.

The decisions that sit beside this one, each in its own file:

- How a hosted server is made:
  [0045-broker-makes-hosted-servers.md](./0045-broker-makes-hosted-servers.md).
- Which host it runs on: [0046-hosted-server-host.md](./0046-hosted-server-host.md).
- What the AIs are called: [0054-ais-named-by-plan.md](./0054-ais-named-by-plan.md).
- How it is paid for: [0019](./0019-paying-for-a-hosted-server.md).

## Consequences

- Majordome sells one thing, a server. It holds no API key for a customer and counts no usage.
- What the customer can do with the AI depends on the plan they pay its maker for, not on
  Majordome.
- The image has to carry the program of every AI on offer, so that a hosted server can sign in
  to any of them ([0047-one-container-image.md](./0047-one-container-image.md)).

**Changed since:** a hosted server that is paid for no longer offers all four AIs. Since
2026-11-29 it offers Claude and Mistral only; one made from an invite offers all four
([0020](./0020-hosted-ais.md), `majordomeAisOn` in `packages/shared/src/majordome.ts`).

**Revisit if:** customers ask for an AI included in the price, which would bring API keys and
metering with it.
