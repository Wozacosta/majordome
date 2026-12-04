# 0002: A hard fork of T3 Code that adds and does not edit

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Product

## Context

Majordome is a public, open-source second brain and always-on agent app. T3 Code already has the
runtime, the provider adapters and the transport such an app needs, under the MIT licence. T3 Code
is a coding app and keeps changing, so the fork had to say what it does with T3's coding features
and how it keeps taking upstream's fixes.

## Decision

Majordome is a hard fork of T3 Code (MIT, T3's copyright notice kept) that adds and does not edit.

- **Coding stays in the real T3 Code.** T3's coding UI is hidden behind a flag that is never
  exposed. It is kept only to make upstream merges easy.
- **Add, don't edit.** `upstream` (pingdotgg/t3code) stays a git remote. T3's core (runtime,
  provider adapters, transport) stays close to upstream. Brain features go in new packages and
  routes.
- Upstream fixes are cherry-picked.

## Consequences

Upstream's fixes keep applying because the core stays close to upstream's. The cost is code
Majordome carries without showing it: the coding UI stays in the tree, hidden. Majordome is not a
place to code; that need is covered by T3 Code itself.

**Changed since:** upstream is merged, not cherry-picked. `docs/contributing/README.md` says
"Merge, never rebase", and the history has whole-upstream merge commits such as "chore: merge
upstream T3 Code (491 commits)".

**Revisit if:** Majordome stops merging upstream T3 Code. The hidden coding UI is kept only for
those merges.
