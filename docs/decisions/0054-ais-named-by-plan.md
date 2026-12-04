# 0054: An AI is named by the plan its owner pays for

- **Status:** accepted
- **Date:** 2026-11-28
- **Area:** AI accounts

## Context

Since 2026-11-28 a server can be signed in to ChatGPT or Gemini as well as Claude
([0018](./0018-hosted-servers.md)). The programs that run them have names of their own, Codex
and Antigravity, which are not what a person pays for. On 2026-11-29 Mistral joined, run through
Vibe, Mistral's own program from the ACP Registry, and every registry agent shares one driver.

## Decision

Majordome names an AI by the plan its owner pays for: "ChatGPT" and "Gemini", not Codex and
Antigravity. The list is `MAJORDOME_AIS` in `packages/shared/src/majordome.ts`.

Since 2026-11-29 Mistral is the fourth, run through Vibe. An account is Mistral by its registry
agent id, since every registry agent shares one driver.

## Consequences

- A person sees the name on their bill, not the name of a program.
- The driver alone no longer says which AI an account is. Code that needs the AI asks
  `majordomeAiOf`, which also checks the registry agent id.
- Another agent from the ACP Registry is not one of Majordome's AIs until it is added to
  `MAJORDOME_AIS` with its agent id.
