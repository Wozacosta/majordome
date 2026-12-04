# 0009: New notes welcome their owner once

- **Status:** accepted
- **Date:** 2026-11-27
- **Area:** Notes and memory

## Context

The setup page's fields only exist on the computer, and a phone owner is sent to a browser for
setup. So someone who starts on the phone was never asked their name.

## Decision

New notes welcome their owner once (2026-11-27). The name is also asked by a card on Today, on web
and phone alike, followed by three cards on how Majordome works.

- The folder's config carries `welcome: pending` from the day it is started until the card is
  finished or skipped.
- So it shows once per folder, whichever device ends it, and never on a folder older than the
  card.
- The words are shared (`majordomeWelcome.ts`).
- On the phone it is a sheet that asks the name alone (2026-11-27): the card stacked on Today's own
  hints read as clutter.

## Consequences

- The state lives in the notes folder's config, not on a device, so no device has to remember
  that the welcome was shown.
- A folder started before the card never shows it.
- The phone does not show the three cards on how Majordome works.
