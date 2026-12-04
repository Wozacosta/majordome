# 0017: One server owns everything

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Servers and sync

**One server owns everything by default.** The vault, its history, big files and sensitive
documents live on one Majordome server; the desktop app and the phone are windows onto it, so
most people never need sync. It runs on "this computer" by default (background service), with
"Set up a server for me" (one button, Hetzner) or a terminal guide for 24/7 routines.

The app connects to several servers at once and lists all their threads together. New threads
start on the notes folder's home (2026-11-22): the always-on server (a connected server other
than the app's own that runs the folder's routines and whose provider is signed in), else the
app's own server. A phone only sees the always-on server, so conversations kept on the owner's
computer were invisible there. When the home is another server that cannot be reached, the app
refuses to start a thread rather than split a topic's history. Existing threads are not moved; a
topic's thread on a server that is not its home is listed under the topic.
