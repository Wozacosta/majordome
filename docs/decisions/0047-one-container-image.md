# 0047: One package, one container image, wherever the server runs

- **Status:** accepted
- **Date:** 2026-11-23
- **Area:** Servers and sync

## Context

A Majordome server runs in several places: on a Mac, on a VPS, and on a per-user cloud machine
for hosted Majordome ([0018](./0018-hosted-servers.md)). A hosted server has a 3 GB volume, and
the program of an AI can be large: Gemini's is 280 MB and would not fit comfortably there.

## Decision

There is one package and one container image. The same server runs on a Mac, a VPS or a per-user
cloud machine.

The image carries the program of each AI a server can sign in to:

- Since 2026-11-28 it carries all three programs, for Claude, ChatGPT and Gemini.
- Since 2026-11-29 it carries Vibe too, Mistral's own program from the ACP Registry, which runs
  Mistral.

## Consequences

- A hosted server signs in to an AI with no download, and the programs stay off its small
  volume.
- There is no separate build for hosted servers to keep in step with the one people run
  themselves.
- The image is larger, and each program's version is fixed in the image (`Dockerfile`), so a
  newer program arrives with a new image.
