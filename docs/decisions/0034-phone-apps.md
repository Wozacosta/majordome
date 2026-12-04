# 0034: Native phone apps, built on upstream's

- **Status:** accepted
- **Date:** 2026-11-23
- **Area:** Phone

A native iPhone app, after the home-screen web app. It pairs with the owner's server like the PWA and adds what
a web app can't: it opens with no connection, and what is typed offline is kept and sent when
the server is reachable. The assistant still runs on the server: an iPhone can't run Claude Code
or sign in with a Claude plan, and a pay-per-use API key is not the deal Majordome offers.
Editing existing notes offline stays with Obsidian, which keeps sync conflicts off the phone.
Built as a Majordome mode on top of upstream's React Native app (`apps/mobile`), add, don't
edit, so its pairing, connection layer, chat and on-device database are reused and upstream
merges stay cheap. A Swift rewrite would redo all of that.

- **First cut, the owner's phone through TestFlight:** Majordome's name, icon and bundle ID
  under the owner's Apple account, with T3 Connect sign-in off; pair; chat with the assistant;
  Today; offline capture of a note or a request, shown as waiting to send.
- **Where the first cut stands (2026-11-23):** it builds and runs in the iPhone simulator as
  Majordome (identifier `io.github.wozacosta.majordome.ios`, the owner's Apple team), pairs,
  lists the topics as conversations above the other chats, and opened on Today (since 2026-11-28
  it opens on that list, see [0010](./0010-phone-opens-on-topics.md)): the day's note, to-dos
  that can be ticked, and a box that adds a line to the note. A line typed with no connection is kept on the phone, shown as
  waiting, and sent when the server answers; the app reopens offline on the note it last saw.
  Requests typed offline use upstream's own message outbox. Not done: a TestFlight build, a
  run on a real phone, and the long tail of coding words on the chat screens.
- **Then:** push sent by the owner's server with the owner's own Apple push key (the same four
  kinds as web push), share-sheet "Send to Majordome", and the remaining screens (topics, feed,
  routines, notes). The share sheet is also how a link reaches the reading list from the
  phone: a home-screen web app cannot appear in the iPhone share sheet, so until then links are
  pasted in the app, and no Apple Shortcut or token endpoint is built as a stopgap.
- **Where it ships first (2026-11-24):** Mac, iPhone and Android. Linux and Windows come
  after; until then the landing page marks them "coming soon" and takes an email, kept by
  the address broker, for one message when each is ready. This replaces "not planned: the
  App Store and Android". The PWA stays the phone until the apps are out.
