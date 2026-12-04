# 0026: Four kinds of notification; the phone apps' go through the address broker

- **Status:** accepted
- **Date:** 2026-11-28
- **Area:** Phone

**Push notifications, only four kinds:** a run is waiting for you, "Start my day" finished (its
first line), a run couldn't finish, and an agent's `notify_me` when you asked it to tell you
(one per thread every 30 seconds). "Notifications" lists the devices that get them; "Your
phone" is setup only.

**Push for the phone apps goes through the address broker (2026-11-28).** Apple's and
Google's sending keys belong to the app's publisher, and a public app cannot put them in
each owner's server, so "the owner's own Apple push key" in [0034](./0034-phone-apps.md) only ever worked for the
owner. The phone gives its device token to each computer it is paired with, over the
connection it already has; the computer keeps it beside its web-push devices, so one
decision reaches both; and it sends each notification to `POST /v1/push` on the broker,
signed with the Ed25519 key it already signs address requests with. The broker checks the
signature, limits each key and each network per hour, and forwards to APNs or FCM. It
stores no token, title or text, only the counts. The cost, said in the user guide: a
notification's title and line pass through the broker and Apple or Google, where web push
goes straight from the server, encrypted for the browser. A server with another address
service, or an organization's policy against outside connections, sends no native push and
the phone says so.
