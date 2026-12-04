# 0034: A native phone app, built on upstream's and not rewritten

- **Status:** accepted
- **Date:** 2026-11-23
- **Area:** Phone

## Context

The phone was a home-screen web app (see [0024](./0024-phone-access.md)). A web app cannot open
with no connection, cannot keep what is typed offline, and cannot appear in the iPhone share
sheet. A native iPhone app was wanted after the home-screen web app, and there were two ways to
build one: on upstream's React Native app, or as a Swift rewrite.

## Decision

A native iPhone app, built as a Majordome mode on top of upstream's React Native app
(`apps/mobile`): add, don't edit. Its pairing, connection layer, chat and on-device database are
reused, and upstream merges stay cheap. A Swift rewrite would redo all of that.

- **What it adds.** It pairs with the owner's server like the PWA and adds what a web app can't:
  it opens with no connection, and what is typed offline is kept and sent when the server is
  reachable.
- **The assistant still runs on the server.** As written on 2026-11-23: an iPhone can't run
  Claude Code or sign in with a Claude plan, and a pay-per-use API key is not the deal Majordome
  offers. The decision is the same whichever AI account the owner uses: it runs on the server.
- **No offline editing of existing notes.** That stays with Obsidian, which keeps sync conflicts
  off the phone.

The order of the work:

- **First cut, the owner's phone through TestFlight:** Majordome's name, icon and bundle ID
  under the owner's Apple account, with T3 Connect sign-in off; pair; chat with the assistant;
  Today; offline capture of a note or a request, shown as waiting to send.
- **Where the first cut stands (2026-11-23):** it builds and runs in the iPhone simulator as
  Majordome (identifier `io.github.wozacosta.majordome.ios`, the owner's Apple team), pairs,
  lists the topics as conversations above the other chats, and opened on Today (since 2026-11-28
  it opens on that list, see [0010](./0010-phone-opens-on-topics.md)): the day's note, to-dos
  that can be ticked, and a box that adds a line to the note. A line typed with no connection is
  kept on the phone, shown as waiting, and sent when the server answers; the app reopens offline
  on the note it last saw. Requests typed offline use upstream's own message outbox. Not done: a
  TestFlight build, a run on a real phone, and the long tail of coding words on the chat
  screens.
- **Then:** push sent by the owner's server with the owner's own Apple push key (the same four
  kinds as web push), share-sheet "Send to Majordome", and the remaining screens (topics, feed,
  routines, notes).

Which systems Majordome ships on first, decided the next day, is in
[0048](./0048-where-it-ships-first.md).

## Consequences

Upstream's work on pairing, the connection, chat and the on-device database comes for free with
each merge, as long as Majordome adds beside it and does not edit it. The phone never runs the
assistant, so it needs the server to answer; offline it only captures.

Left out:

- A Swift rewrite, because it would redo what upstream's app already has.
- Running the assistant on the phone, and a pay-per-use API key.
- Editing existing notes offline in the app.
- An Apple Shortcut or a token endpoint as a stopgap for links. The share sheet is how a link
  reaches the reading list from the phone. A home-screen web app cannot appear in the iPhone
  share sheet, so until the share sheet is there, links are pasted in the app.

**Changed since:** push with the owner's own Apple push key only ever worked for the owner; the
phone apps' push goes through the address broker since 2026-11-28
([0055](./0055-phone-push-through-broker.md)). The "not done" list is
out of date: the iPhone app is on the App Store since 0.10.119, and there is an Android app
(`CHANGELOG.md`).

**Revisit if:** building beside upstream's app stops being cheap: upstream drops or rewrites its
React Native app, or merges start to need edits to Majordome's mode each time.
