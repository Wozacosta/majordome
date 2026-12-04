# 0001: Majordome is the name, `majord` its always-on process

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Product

## Context

The project started under a codename, `servo`. It needed a public name, a name for the process
that keeps running in the background, and an icon.

## Decision

`servo` is the codename; **Majordome** is the public name and the product. `majord` is its
always-on process.

- `majord` follows the Unix daemon tradition (launchd, systemd, sshd). It is the CLI command, the
  launchd and systemd service names and the log prefix.
- The icon is a cloche, the butler's serving dome ("dome" is in the name). Its knob is a green
  status light.
- The wordmark can show the daemon inside the name: **majord**ome.

## Consequences

Two names are in use: Majordome for the product and everything a person sees, `majord` for the
command, the background service and its log. `servo` remains only as the repository's codename.

**Changed since:** there is no systemd service named `majord`. `majord service` installs a launchd
agent on macOS only and says so: "majord runs in the background on macOS for now. On a server, run
Majordome's container image." (`apps/server/src/cli/majord.ts`). The log file is `majord.log`
(`packages/shared/src/majord.ts`).
