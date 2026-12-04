# 0002: A hard fork of T3 Code that adds and does not edit

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Product

A public, open-source second brain and always-on agent app. A hard fork of T3 Code (MIT, T3's
copyright notice kept).

Coding stays in the real T3 Code. T3's coding UI is hidden behind a flag that is never exposed,
kept only to make upstream merges easy.

**Add, don't edit.** `upstream` (pingdotgg/t3code) stays a git remote. T3's core (runtime,
provider adapters, transport) stays close to upstream; brain features go in new packages and
routes. Upstream fixes are cherry-picked.
