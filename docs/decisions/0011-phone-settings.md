# 0011: Settings on the phone leads with state and can be talked to

- **Status:** accepted
- **Date:** 2026-11-28
- **Area:** Phone

## Context

Settings on the phone had to say first how the things the owner depends on are doing, and give a
way to ask about the set-up in words. This was decided on 2026-11-28, with the phone's new first
screen (see [0010](./0010-phone-opens-on-topics.md)).

## Decision

Settings on the phone leads with state, and can be talked to (2026-11-28).

- **State first.** The computer and the AI accounts are the first rows and say how they are
  doing. Each computer's page owns its own switches.
- **A chat for the set-up.** A button in the header opens one continuing "Set-up" chat. It is
  stored like the routines conversation and left off the list unless it waits for the owner.
- **No new powers.** The Set-up chat uses the tools every chat already has. What the assistant
  may change was not widened.

## Consequences

The Set-up chat needs no storage or permissions of its own: it is one more conversation, and it
can change only what any chat can. It stays out of the way of the topics until the owner has
something to answer in it.

In the code, "waits for the owner" means an OK or an answer; a new reply alone does not put the
Set-up chat on the list (`listedOnHome` in `apps/mobile/src/majordome/home.logic.ts`).
