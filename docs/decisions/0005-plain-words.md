# 0005: Plain words, for people who are not technical

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Product

## Context

Majordome is for non-technical people. It is built on T3 Code, an app for developers, and on git,
GitHub and Tailscale, whose words mean nothing to them. T3 Code's own words for a finished chat
("settle", "archive") also had to be chosen again, and topics needed a word of their own.

## Decision

Majordome is opinionated, for non-technical people. Screens use plain words ("History", "Undo
this", "Back up", "Your phone"), not git, GitHub, Tailscale, terminal or API key.

The words for finishing something:

- T3's "settle" is **Done** in Majordome ("Mark as done", the Done section, "Bring back").
- **Archive** keeps its name and means out of sight, in Settings.
- A topic is never "done": it is **closed** ("Close this topic", Closed topics, "Reopen").

## Consequences

Every new screen has to find a plain word for what it does before it ships. Code, settings keys
and contracts keep T3's names, so the word on screen and the name in the code differ
(`apps/web/src/settleWording.ts`).

Early versions may show some plumbing when there is no simpler way yet.
