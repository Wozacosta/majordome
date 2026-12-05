# 0019: A hosted server is paid three ways, kept as one record

- **Status:** accepted
- **Date:** 2026-11-24, changed 2026-12-05
- **Area:** Servers and sync

## Context

A hosted server ([0018](./0018-hosted-servers.md)) is paid for, and people get it from three
places: the website, the iPhone app and the Android app. Apple and Google sell what their stores'
apps offer, and tax has to be handled wherever the buyer lives. Until then a hosted server was
made from an invite code only.

## Decision

A hosted server is paid for in three ways that end in one record (2026-11-24). The broker keeps
who has paid in its own database.

The three ways:

- By card on `majord.me/start` through Stripe, with Managed Payments, so Stripe's Link is the
  seller of record and handles tax.
- In the iPhone app through Apple's In-App Purchase, talking to StoreKit directly with no
  RevenueCat between.
- In the Android app from Google Play through Play Billing.

Apple and Google are the sellers for their stores.

The rules:

- One monthly price, the same everywhere, with a free trial once per account.
- The broker only ever asks a provider how a subscription stands. It never believes a notice or
  the phone.
- One live subscription and one server per account.
- A server no longer paid for is stopped and its notes kept 30 days before it is deleted.
- Invites stay, for people let in for free.
- A phone app installed from a store (the App Store, Google Play) never points to the website to
  buy.
- The Android app installed from GitHub pays on Majordome's own page, opened from the app:
  Google's billing only runs in an app installed from its store (settled 2026-12-05).
- No feature depends on having paid: a hosted server and one on the owner's own Mac do the same
  things, except for the AIs it offers ([0020](./0020-hosted-ais.md)).

## Consequences

- One database says who has a server, whichever way they paid, so the rest of the broker does
  not care which provider took the money.
- Three payment providers have to be kept working, each with its own rules and its own way of
  saying how a subscription stands.
- Asking the provider each time is slower than trusting a notice, and it cannot be faked from a
  phone.
- The Android app has two ways to pay, picked by where it was installed from (`SOLD_ON_WEB` in
  `apps/mobile/src/majordome/hostedSignup.ts`; `CHANGELOG.md`, 0.10.107).
- Left out: RevenueCat between the app and StoreKit, features kept for people who paid, and a
  link from a store's app to the website to buy.

**Revisit if:** Apple or Google change what an app from their store may sell or point to.
