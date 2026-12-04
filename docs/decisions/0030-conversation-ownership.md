# 0030: Each conversation has one owner server

- **Status:** accepted; copies on other servers dropped
- **Date:** 2026-11-15
- **Area:** Servers and sync

Sessions:

- Each thread has one owner server, and only the owner writes to its event log. Every other
  server keeps a read-only copy.
- To continue a thread elsewhere, ownership is handed off and the new server starts a fresh
  provider session from the transcript.
- Logs travel through a separate `brain-sessions` git repo, `age`-encrypted, pushed after every
  turn.
- Before an event leaves the server that recorded it, secrets are removed, Tier B content is
  replaced by a placeholder, and large tool output is summarized.

Copies on other servers and the `brain-sessions` repo were dropped unless asked for: the app
already lists every server's conversations together. See M7 in the
[milestones](./historical/milestones.md).
