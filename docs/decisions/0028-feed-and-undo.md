# 0028: The feed, Undo this and the Overview

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Always-on

**Feed:** one screen, newest first: each routine or thread run with its status (done, failed,
waiting for you), the start of the agent's reply, the notes it changed and **Undo this**.

**Undo this** reverts that run's commit as a new commit ("Undo: …"), never rewriting history. If
later changes touched the same lines, it stops, says so, and leaves the vault untouched.

The Overview screen shows servers, the runner, sync state, schedules, which secrets resolve, the
Tier B access log and index health.
