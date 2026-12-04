# 0056: No hosted server keeps a pasted Claude token

- **Status:** accepted
- **Date:** 2026-11-29
- **Area:** Servers and sync

## Context

There are two ways to sign a server in to Claude: Sign in to Claude, which completes on Claude's
own page, and pasting a token from `claude setup-token`. On a hosted server
([0018](./0018-hosted-servers.md)) a pasted token would be kept on a machine Majordome runs.
Anthropic does not let a platform collect or store Claude sign-in tokens.

## Decision

No hosted server keeps a Claude token pasted from `claude setup-token`. This holds for every
hosted server, paid or from an invite. Sign in to Claude, which completes on Claude's own page,
stays.

## Consequences

- On a hosted server there is one way in to Claude, and it ends on Claude's own page.
- A server the owner runs is not a platform holding someone else's token, so the rule does not
  apply there.
- The server enforces it when settings are saved (`withoutNewClaudeSignInTokens` in
  `apps/server/src/majordome/hostedClaudeToken.ts`). That code refuses a new token only: one a
  hosted server kept from before stays until it is removed, and it can still be removed.

**Revisit if:** Anthropic lets a platform collect or store Claude sign-in tokens.
