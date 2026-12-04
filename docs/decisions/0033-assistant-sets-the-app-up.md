# 0033: The assistant sets the app up too, one sorted change at a time

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Always-on

## Context

The owner talks to the assistant about everything else, so they also ask it about the app
itself: is the backup working, add a topic, change a limit. Settings screens held all of that,
and an agent could neither read them nor change them. Letting an agent change settings freely
was not an option either: some changes are hard to take back, and some must stay in the owner's
hands.

## Decision

The assistant sets the app up too. An agent reads what the settings screens show with
`get_majordome_status` and makes one change at a time with `change_majordome_setting`.

One table (`apps/server/src/majordome/settingsChanges.ts`) sorts every change into one of three
kinds:

- **Safe ones happen at once:** back up now, routine limits, adding or renaming a topic.
- **Ones that are hard to take back first show the owner a card:** stopping a backup, forgetting
  a sign-in, removing a topic or a private document. The card is in the conversation. It is the
  secret request card with `delivery: "approval"`, and nothing happens without a yes.
- **Some are never done by an agent:** sign-ins, passphrases, adding a private document, a phone
  and the always-on server. The agent answers with the screen to open.

## Consequences

- One table decides, so the tool's description, the service and the tests cannot disagree about
  what an agent may change.
- A new setting an agent can change needs a row in that table, and with it a choice between the
  three kinds.
- An agent makes one change per call, so each risky change gets its own card and its own yes.
- Sign-ins, passphrases, private documents, phones and the always-on server stay with the owner,
  even when the owner asks the assistant to do them. The answer is where to go.

**Changed since:** routine limits are no longer a safe change. Since 2026-11-17 changing them
first shows the owner a card, because the limits cap what Majordome does on its own. The table
has also grown. Reordering topics and moving a routine under a topic happen at once. Moving the
routines to this computer and bringing another notes folder in need a yes. Keeping or removing a
skill and letting a device get notifications are the owner's alone. Seen in
`apps/server/src/majordome/settingsChanges.ts`.
