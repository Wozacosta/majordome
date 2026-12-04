# 0033: The assistant sets the app up too

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Always-on

**The assistant sets the app up too.** An agent reads what the settings screens show with
`get_majordome_status` and makes one change at a time with `change_majordome_setting`. One table
(`apps/server/src/majordome/settingsChanges.ts`) sorts every change: safe ones happen at once
(back up now, routine limits, adding or renaming a topic); ones that are hard to take back
(stopping a backup, forgetting a sign-in, removing a topic or a private document) first show the
owner a card in the conversation, the secret request card with `delivery: "approval"`, and
nothing happens without a yes; sign-ins, passphrases, adding a private document, a phone and the
always-on server are never done by an agent, which answers with the screen to open.
