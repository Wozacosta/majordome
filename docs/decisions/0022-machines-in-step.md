# 0022: Two machines stay in step directly, with no forge

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Servers and sync

## Context

The server's vault already is the git repo. The same notes can sit on two machines, the owner's
computer and a server, and change on both. Something has to carry the changes from one to the
other, and a vault may also push to a git remote as a backup
([0023](./0023-backup.md)), whose history the exchange must not disturb.

## Decision

No forge. Two machines stay in step directly, with nothing between them.

- **One machine does the work.** One server (the owner's computer) holds a link to the other: its
  address and an owner session there, kept in the secret store. The other only answers and only
  fast-forwards.
- **Every 5 minutes** the linking machine asks the other for what is new since the last commit it
  knows, rebases its own saved changes on top, and sends them as a git bundle over Tailscale HTTPS.
- **The app makes the link.** The desktop app makes it by itself when it sees the same brain on
  its own server and on another connected one, and the one-button move
  ([0029](./0029-server-from-the-app.md)) makes it when the notes are copied.
- **The link looks after itself.** The session is replaced before its 30 days run out. A link the
  other machine no longer accepts is made again by the app.
- **Link and remote are independent.** A vault may have a link, a git remote, both or neither, and
  neither waits for the other.
- **The backup's history is never rewritten to fit the other machine.** The exchange with the
  other machine runs before the push to the git remote, so both normally get the same history.
  When this machine's commits are already on the remote and the other machine has new ones too
  (the two were out of touch), this machine does not rebase: the other one replays its own new
  commits on top instead. Without this the two upstreams would each ask for a different order
  forever.
- **Majordome never force-pushes.**
- **For people who edit in Obsidian on a laptop,** the server can expose its vault as a git remote
  (advanced).

What happens when one note changed on both machines is its own decision:
[0037-keep-both-versions.md](./0037-keep-both-versions.md).

## Consequences

- Nothing has to be set up or paid for at a forge for two machines to hold the same notes. GitHub
  stays an optional off-site copy ([0023](./0023-backup.md)), not how machines stay in step.
- The two machines are not equals: only the linking one starts an exchange, so the answering one
  gets changes only as often as the other asks.
- When the two were out of touch and the remote already has this machine's commits, the other
  machine has to replay its own commits. That is the cost of leaving the backup's history alone.
- Per the [milestones](./historical/milestones.md) (M7), this was untested between two real
  servers when it was written down.

**Changed since:** a new pair is no longer linked by itself. Any connected server can claim to
hold the same notes, so the app asks once under Settings > Back up my brain, and "Not now" is
kept. A pair the owner agreed to, and a link that needs making again, are still linked without
asking (`apps/web/src/components/majordome/peerLink.logic.ts`,
`apps/web/src/components/majordome/useKeepMachinesInStep.ts`, and "Majordome asks before keeping
two computers in step" in `CHANGELOG.md`).

**Changed since:** the server does not expose its vault as a git remote. The
[milestones](./historical/milestones.md) (M7) record it as dropped unless asked for, because the
GitHub backup is that remote, and nothing in `apps/server/src/majordome/` serves one.

**Revisit if:** someone asks to edit in Obsidian on a laptop against the server's vault and the
GitHub backup does not cover it.
