# 0019: How a hosted server is paid for

- **Status:** accepted
- **Date:** 2026-11-24
- **Area:** Servers and sync

**How a hosted server is paid for (2026-11-24).** Three ways, one record: by card on
`majord.me/start` through Stripe (Managed Payments, so Stripe's Link is the seller of record and
handles tax), in the iPhone app through Apple's In-App Purchase, talking to StoreKit directly
with no RevenueCat between, and in the Android app from Google Play through Play Billing. Apple
and Google are the sellers for their stores.
One monthly price, the same everywhere, with a free trial once per account. The broker keeps who
has paid in its own database and only ever asks a provider how a subscription stands, never
believing a notice or the phone. One live subscription and one server per account. A server
no longer paid for is stopped and its notes kept 30 days before it is deleted. Invites stay,
for people let in for free. The phone app never points to the website to buy. No feature
depends on having paid: a hosted server and one on the owner's own Mac do the same things,
except for the AIs it offers ([0020](./0020-hosted-ais.md)).
