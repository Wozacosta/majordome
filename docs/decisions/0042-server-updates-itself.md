# 0042: A server updates itself from a timer on the host

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Servers and sync

## Context

A server made from the app ([0029](./0029-server-from-the-app.md)) has nobody logging in to it,
and a server set up by hand should not need its owner to pull new versions. Majordome runs there
in a container, and a container cannot replace itself without the Docker socket, which is not
mounted.

## Decision

A server updates itself, and the host does it, not the container.

- A systemd timer on the host pulls `latest` at 05:00 in the owner's time zone.
- It restarts Majordome only when the image changed, and prunes untagged images.
- It is installed by `deploy/install-updates.sh`, the same file for created and hand-made
  servers.

## Consequences

- The Docker socket stays out of the container.
- Created and hand-made servers update the same way, from one file.
- Left: updating servers created before the timer existed (pinned image, no way in: remove and
  set up again).
- Left: holding an update while a run is in progress.

**Changed since:** the timer no longer pulls `latest`. The update reads the image digest the
newest release names (`image-digest.txt` on the release), writes it to
`docker-compose.override.yml`, pulls that image and removes the older ones, so moving a tag on
the registry changes nothing on a server. A server set up by hand before this gets it by running
the update command from the guide once more (`deploy/install-updates.sh`,
`apps/server/src/majordome/serverMoveUpdates.ts`, and "A server updates to the exact version a
release names" in `CHANGELOG.md`).

**Revisit if:** the container gets a way to replace itself that does not need the Docker socket
mounted.
