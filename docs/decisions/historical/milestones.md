# Milestones

The order Majordome was built in, kept as a record. Not a place for new decisions.

1. **M1.** Fork, hide the coding UI, open a vault as the workspace, note viewer, chat with the
   memory layers loaded, one commit per run. _Done._
2. **M2.** Explicit runner on top of scheduled tasks, default routines, inbox watcher, feed, History
   with "Undo this". _Done._
3. **M3.** Phone (PWA, web push, QR pairing, guided Tailscale) and "Back up my brain" (autosave,
   GitHub, folder), then iCloud Drive as a named choice, then Google Drive.
4. **M4.** One server by default: container image, "Move to an always-on server" guide, provider
   sign-in from the phone or desktop, big files and sensitive documents served by the server.
   _Done:_ the signed macOS app on GitHub Releases, `majord` as a login service
   the app installs (on by default, "Quit Majordome Completely" stops it), the container image with
   a Tailscale sidecar, and the guide. Claude signs in on a server from the app (a link and a code). Big files and sensitive documents wait for M5.
5. **M5.** Keychain, encrypted-file and `exec` secret providers; Tier B with `age`. _Done._
   Tier A: Keychain, encrypted file (`majord secret set`), command and environment variable sources
   beside 1Password, and the Secrets settings page is on. The encrypted file's key sits beside it,
   readable only by the server's user: it protects a copied or backed-up file, not a server that is
   already compromised. Tier B: Settings > Private documents, the two agent tools, the access log.
6. **M6.** Dreaming, search index, Overview screen. _Done:_ dreaming is a fourth default routine,
   "Tidy my memory", nightly at 3:30, skipped without a run when no note changed since the last one.
   The search index is a per-vault SQLite file in the server's state, with search in Notes and the
   `search_notes` agent tool. Overview is a health page: one verdict, then machines, routines,
   notes, AI and access, and phone, each line linking to where it is fixed; it lists secret sources
   but not whether each secret resolves, which needs a server check that reads them.
7. **M7.** Advanced. _Done:_ two machines keep the notes in step directly every 5 minutes, linked
   by the app with nothing to set up, with GitHub as an optional backup beside it; both versions
   kept when a note changes in two places. _Untested between two real servers._ _Dropped unless
   asked for:_ session replication (the app already lists every server's conversations together,
   and a conversation can be handed to another server), and a git remote served by the server for
   Obsidian on a laptop (the GitHub backup is that remote).
8. **One-button move.** See [0029](../0029-server-from-the-app.md).
9. **M8, native phone apps.** See [0034](../0034-phone-apps.md) and
   [0026](../0026-notifications.md).
10. **Hosted Majordome.** See [0018](../0018-hosted-servers.md).
11. **Later, from the owner's TestFlight notes (2026-11-24).** Four things asked for while using
    the iPhone app, in no order; not designed yet unless marked done:
    - **A topic's side panel on the phone.** Done 2026-11-25: a chat's header on the iPhone
      opens a sheet with "In short", the key facts and, for a topic, its files (open, add,
      remove). Left on the computer only: "Draw it", key-fact search, and adding or removing a
      private document.
    - **What a topic can reach, and taking it away.** Done 2026-11-25, without per-topic scoping
      (the owner dropped it): Settings, Passwords and keys lists the keys saved for the assistant
      on a server, on the phone and the computer, and each can be removed there. See
      [0032](../0032-saved-keys.md).
    - **What one topic knows of the others.** Done 2026-11-25:
      [0035](../0035-other-topics.md).
    - **Choosing the model again.** Done 2026-11-25: [0036](../0036-model-levels.md).
