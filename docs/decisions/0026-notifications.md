# 0026: Only five kinds of notification

- **Status:** accepted
- **Date:** 2026-11-28, changed 2026-12-05
- **Area:** Phone

## Context

The server sends push notifications to the owner's devices. Which events earn one had to be
limited, and the owner needed one place that shows which devices get them.

## Decision

Push notifications come in only five kinds:

1. A run is waiting for you.
2. "Start my day" finished. The notification carries its first line.
3. A run couldn't finish.
4. An agent's `notify_me`, when you asked it to tell you. One per thread every 30 seconds.
5. "Routines can't run", once each time a server's routines have been unable to run for ten
   minutes (`decideRoutinesBlockedPush` in `apps/server/src/majordome/pushDecision.ts`; made the
   fifth kind on 2026-12-05).

One page, "Phone & notifications", sets up the phone and lists the devices that get them
(`apps/web/src/components/majordome/NotificationsSections.tsx`).

How the native phone apps receive these is a separate decision:
[0055](./0055-phone-push-through-broker.md).

## Consequences

The list is short enough to say in one breath, and the phone apps get the same kinds as a
browser. Anything else the server does is not announced. An agent cannot send more than one
`notify_me` per thread every 30 seconds. Routines that silently stopped were the one thing the
owner could not learn any other way without opening the app, which is why it earned a kind.

**Revisit if:** a sixth kind is asked for. Each one added makes the others easier to ignore.
