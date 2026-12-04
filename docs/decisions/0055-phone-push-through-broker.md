# 0055: Push for the phone apps goes through the address broker

- **Status:** accepted
- **Date:** 2026-11-28
- **Area:** Phone

## Context

Apple's and Google's sending keys belong to the app's publisher, and a public app cannot put
them in each owner's server. So "the owner's own Apple push key" in
[0034](./0034-phone-apps.md) only ever worked for the owner. The phone apps needed another way
to get the notifications of [0026](./0026-notifications.md).

## Decision

Push for the phone apps goes through the address broker (2026-11-28). The owner's server does
not hold Apple's or Google's keys; the broker does, and forwards.

- The phone gives its device token to each computer it is paired with, over the connection it
  already has.
- The computer keeps the token beside its web-push devices, so one decision reaches both.
- The computer sends each notification to `POST /v1/push` on the broker, signed with the Ed25519
  key it already signs address requests with.
- The broker checks the signature, limits each key and each network per hour, and forwards to
  APNs or FCM.
- The broker stores no token, title or text, only the counts.

## Consequences

One decision in the server reaches browsers and phone apps alike, and the computer needs no new
key.

The cost, said in the user guide: a notification's title and line pass through the broker and
Apple or Google, where web push goes straight from the server, encrypted for the browser.

A server with another address service, or an organization's policy against outside connections,
sends no native push, and the phone says so.

**Revisit if:** a public app can send native push without its publisher's keys, or passing a
notification's title and line through the broker stops being acceptable.
