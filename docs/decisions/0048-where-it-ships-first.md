# 0048: Mac, iPhone and Android first; Linux and Windows after

- **Status:** accepted
- **Date:** 2026-11-24
- **Area:** Product

## Context

Until 2026-11-24 the plan read "not planned: the App Store and Android". With a native phone app
under way (see [0034](./0034-phone-apps.md)), which systems Majordome ships on first had to be
said, and what people on the others are told.

## Decision

Majordome ships first on Mac, iPhone and Android (2026-11-24). Linux and Windows come after.

- Until then the landing page marks Linux and Windows "coming soon" and takes an email, kept by
  the address broker, for one message when each is ready.
- This replaces "not planned: the App Store and Android".
- The PWA stays the phone until the apps are out.

## Consequences

People on Linux and Windows cannot run Majordome yet; they can leave an email and get one
message. The address broker keeps those emails, so it holds one more kind of data.

**Changed since:** the apps are out, so the PWA is no longer the only phone. The iPhone app is
on the App Store since 0.10.119 and the landing page offers it beside majord.me/open
(`CHANGELOG.md`, `site/index.html`). Linux and Windows are still marked "Coming soon" there, with
the email form (`site/index.html`, "Email lists" in `infra/broker/README.md`).
