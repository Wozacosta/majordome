# 0029: A server set up from the app with one button

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Servers and sync

## Context

Moving the notes to an always-on server meant following a guide: SSH, Docker, a Tailscale auth
key and a pairing code. The one-button move does those steps for the owner. Because nobody logs
in to the new server, it also needed a way to pair without a code and a way to be removed without
deleting anything else in the owner's hosting account.

## Decision

**One-button move.** "Set up a server for me" in Settings > Always-on server creates the server,
pairs with it and moves the notes, with nobody logging in to it. _Done, for Hetzner; untested
against real accounts._

- The owner pastes a Hetzner API token and a Tailscale OAuth secret once.
- This computer's server creates a firewalled Hetzner server. Its first-boot script installs
  Docker, starts the `latest` image and installs the nightly update
  ([0042-server-updates-itself.md](./0042-server-updates-itself.md)).
- This computer's server mints the new server's one-time Tailscale key, pairs with it, copies the
  vault as a git bundle over the tailnet, and carries the time zone and the GitHub backup
  sign-in.
- Routines move once a provider is signed in there.
- Provider sign-ins are not copied: a Claude sign-in's refresh token must not live on two
  machines.
- Today's guide (SSH, Docker, auth key, pairing code) stays for other providers.

**A server made from the app is paired without a code.**

- The new server gets one setup secret in its first-boot script and stores it as a single-use
  owner pairing link.
- The secret carries its own expiry, so neither a restart nor wiped state revives it.
- Only the computer that made the server holds it, and it is only reachable on the tailnet.
- That computer then asks the server for ordinary pairing links for the app and the phone.

**Removal deletes by label, not by name.**

- Every Hetzner resource a move creates carries the move's id as a label, and each id is written
  to state before the next call.
- Removing deletes only resources with that label, after bringing notes and routines back.

## Consequences

- The owner needs two keys and no terminal.
- The owner signs in to their AI again on the new server, and routines wait until they have.
- A move that stops halfway can be told apart from the owner's other Hetzner resources, because
  each id is written down before the next call and removal goes by label.
- Left: DigitalOcean, and carrying routines the assistant set up.
- Untested against real accounts when this was written down.

**Changed since:** the page is now Settings > Your servers, with "Set up a server for me" as one
section of it (`apps/web/src/components/majordome/AlwaysOnServerPage.tsx`).

**Changed since:** a server the owner already has no longer needs the whole guide. "Use a server
I already have" gives one line to paste on any Linux server; it installs Majordome there, private
to the owner's Tailscale network, and ends with a link to paste in the app (`deploy/install.sh`,
and "A server you already have, in one command" in `CHANGELOG.md`).

**Changed since:** the first boot still starts the `latest` image
(`apps/server/src/majordome/serverMoveCompose.ts`, `apps/server/src/majordome/serverMovePlan.ts`),
but the nightly update then names the image by the digest the newest release carries. See
[0042-server-updates-itself.md](./0042-server-updates-itself.md).
