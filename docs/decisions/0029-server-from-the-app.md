# 0029: A server set up from the app with one button

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Servers and sync

**One-button move.** _Done, for Hetzner; untested against real accounts._ "Set up a server for
me" in Settings > Always-on server: the owner pastes a Hetzner API token and a Tailscale OAuth
secret once; this computer's server creates a firewalled Hetzner server whose first-boot script
installs Docker, starts the `latest` image and installs the nightly update, mints its one-time
Tailscale key, pairs with it,
copies the vault as a git bundle over the tailnet, carries the time zone and the GitHub backup
sign-in, and moves routines once a provider is signed in there. Provider sign-ins are not
copied: a Claude sign-in's refresh token must not live on two machines. Today's guide (SSH,
Docker, auth key, pairing code) stays for other providers. A server updates
itself: a systemd timer on the host (`deploy/install-updates.sh`, the same file for created and
hand-made servers) pulls `latest` at 05:00 in the owner's time zone, restarts Majordome only
when the image changed, and prunes untagged images. The host does it because a container
cannot replace itself without the Docker socket, which is not mounted. Left: DigitalOcean,
carrying routines the assistant set up, updating servers created before the timer existed
(pinned image, no way in: remove and set up again), and holding an update while a run is in
progress.

**A server made from the app is paired without a code.** The new server gets one setup secret
in its first-boot script and stores it as a single-use owner pairing link; the secret carries
its own expiry, so neither a restart nor wiped state revives it. Only the computer that made
the server holds it, and it is only reachable on the tailnet. That computer then asks the
server for ordinary pairing links for the app and the phone.

**Removal deletes by label, not by name.** Every Hetzner resource a move creates carries the
move's id as a label, and each id is written to state before the next call. Removing deletes
only resources with that label, after bringing notes and routines back.
