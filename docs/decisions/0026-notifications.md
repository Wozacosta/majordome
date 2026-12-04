# 0026: Only four kinds of notification

- **Status:** to confirm: the code sends a fifth kind, "Routines can't run". The code is the rule until this is settled.
- **Date:** 2026-11-28
- **Area:** Phone

## Context

The server sends push notifications to the owner's devices. Which events earn one had to be
limited, and the owner needed one place that shows which devices get them.

## Decision

Push notifications come in only four kinds:

1. A run is waiting for you.
2. "Start my day" finished. The notification carries its first line.
3. A run couldn't finish.
4. An agent's `notify_me`, when you asked it to tell you. One per thread every 30 seconds.

"Notifications" lists the devices that get them. "Your phone" is setup only.

How the native phone apps receive these is a separate decision:
[0055](./0055-phone-push-through-broker.md).

## Consequences

The list is short enough to say in one sentence, and the phone apps get the same kinds as a
browser. Anything else the server does is not announced. An agent cannot send more than one
`notify_me` per thread every 30 seconds.

**Changed since:** the code sends a fifth notification, "Routines can't run", once each time a
server's routines stop being able to run for ten minutes (`decideRoutinesBlockedPush` in
`apps/server/src/majordome/pushDecision.ts`, added on 2026-11-16 by "the owner is told when
routines can't run"). "Notifications" and "Your phone" are now one page, "Phone & notifications"
(`CHANGELOG.md`, `apps/web/src/components/majordome/NotificationsSections.tsx`).
