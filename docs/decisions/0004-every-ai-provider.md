# 0004: Every AI provider works, and works the same

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Product

## Context

T3 Code runs many AI providers through its adapters. Majordome adds brain features on top of
them, and obrain, which it absorbs ([0003](./0003-obrain-is-part-of-majordome.md)), was not
provider-agnostic. The fork had to say whether brain features may depend on one provider.

## Decision

Majordome is provider-agnostic. Every provider T3 supports keeps working, and brain features must
work the same with each of them. obrain becomes provider-agnostic too.

## Consequences

No brain feature may depend on what only one provider can do. Each feature has to be made to work
with every provider.

**Changed since:** Majordome names four AIs and offers them first: Claude, ChatGPT, Gemini and
Mistral (`MAJORDOME_AIS` in `packages/shared/src/majordome.ts`). A paid hosted server offers only
Claude and Mistral ([0020](./0020-hosted-ais.md)).
