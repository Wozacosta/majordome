# 0020: A paid server offers only Claude and Mistral

- **Status:** accepted
- **Date:** 2026-11-29
- **Area:** Servers and sync

## Context

Majordome works with four AIs: Claude, ChatGPT, Gemini and Mistral. On a hosted server
([0018](./0018-hosted-servers.md)) the customer signs in their own account, on a machine that
Majordome sells. Not every maker allows its plan to be used on a server someone else sells:
OpenAI asks for approval before a paid or remotely hosted app uses ChatGPT.

## Decision

A paid server offers only the AIs whose makers clearly allow use on a server someone else sells:
Claude and Mistral (2026-11-29). A server made from an invite, and one the owner runs, offer all
four.

- ChatGPT is not offered on a paid server: OpenAI asks for approval before a paid or remotely
  hosted app uses ChatGPT.
- Gemini is left out.
- Nothing else is offered either: no Cursor, and no agent from the ACP Registry, which could be
  ChatGPT again.
- The broker sets `MAJORDOME_HOSTED_KIND` (`paid` or `invite`) when it makes the server. One
  with none, made before, counts as an invite.
- The server reports no account of an AI it does not offer, so every client follows without a
  rule of its own.

A second rule, for every hosted server, has its own file: no pasted Claude token
([0056-no-pasted-claude-token-on-hosted.md](./0056-no-pasted-claude-token-on-hosted.md)).

## Consequences

- The rule lives in one place, on the server (`majordomeAisOn` and `isOfferedOn` in
  `packages/shared/src/majordome.ts`). The web app, the desktop app and the phone show what the
  server reports.
- A customer whose only plan is ChatGPT or Gemini cannot use a paid server. They can run a
  server of their own, which offers all four.
- This is the one difference between a paid server and one on the owner's own Mac
  ([0019](./0019-paying-for-a-hosted-server.md)).
- A paid server made before 2026-11-29 has no kind and counts as an invite until the kind is set
  by hand (`infra/broker/README.md`).

**Revisit if:** OpenAI gives its approval, or a maker's terms change on whether its plan may be
used on a server someone else sells.
