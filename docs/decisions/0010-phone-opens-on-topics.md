# 0010: The phone opens on the topics, not on Today

- **Status:** accepted
- **Date:** 2026-11-28
- **Area:** Phone

## Context

The phone app opened on Today: a greeting and a box. That gave the owner nothing to read. The
list of topics shows what moved, so it is the better first screen.

## Decision

The phone opens on the topics, not on Today (2026-11-28). There is no tab bar: the list is the
only root.

- **Today** is a strip fixed under the title. It opens the day as a page. Today is one sheet
  (to-dos, routines, journal) with no Overview.
- **Settings** is a button in the header.
- **Chats that wait for the owner** (an OK, an answer, a new reply) rise above the topics. The
  topics otherwise keep the owner's order.
- **Only the first waiting chat is a card.** It answers in place only when the request is one
  short line, because a yes given from a list must be a yes to something fully read.
- **The box at the bottom** opens a new chat with the message sent (`sendOnOpen.ts`). With no
  connection it keeps the words as a journal line.

## Consequences

One list is the whole of home, so there is nothing to switch between. A longer request cannot be
answered from the list: it opens the chat, where all of it shows.

Considered and left out for now:

- A single conversation that files what is said into topics. It was drawn and kept for a later
  comparison.
- Designs where the assistant decides, line by line, whether an answer is wanted. They were kept
  for the same comparison.

**Changed since:** Today on the phone no longer shows the journal. Since 0.10.98 it lists
reminders, the to-dos still open and the routines, and the day's note is a page one tap away
(`CHANGELOG.md` under 0.10.98, `apps/mobile/src/majordome/TodayScreen.tsx`,
`apps/mobile/src/majordome/TodayPageScreen.tsx`). Home's box also has a camera button (0.10.97)
and a button that starts a spoken chat (0.10.98); `sendOnOpen.ts` now serves the camera too.

**Revisit if:** the comparison with the single conversation that files into topics, or with the
designs where the assistant decides whether an answer is wanted, is made and one of them reads
better than the list.
