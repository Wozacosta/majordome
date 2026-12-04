# 0022: Two machines stay in step directly, with no forge

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Servers and sync

**No forge.** The server's vault already is the git repo. For people who edit in Obsidian on a
laptop, the server can expose it as a git remote (advanced).

**Two machines stay in step directly, with no forge between them.** One server (the owner's
computer) holds a link to the other: its address and an owner session there, kept in the secret
store. Every 5 minutes it asks the other for what is new since the last commit it knows, rebases
its own saved changes on top, and sends them as a git bundle over Tailscale HTTPS; the other only
answers and only fast-forwards. The desktop app makes the link by itself when it sees the same
brain on its own server and on another connected one, and the one-button move makes it when the
notes are copied. The session is replaced before its 30 days run out; a link the other machine
no longer accepts is made again by the app. A vault may have a link, a git remote, both or
neither, and neither waits for the other.

**The backup's history is never rewritten to fit the other machine.** The exchange with the
other machine runs before the push to the git remote, so both normally get the same history.
When this machine's commits are already on the remote and the other machine has new ones too
(the two were out of touch), this machine does not rebase: the other one replays its own new
commits on top instead. Without this the two upstreams would each ask for a different order
forever.

**A note changed on two machines keeps both versions as files**, the way Dropbox and iCloud do:
what arrived keeps the name, this machine's version sits beside it as
`name (version from <machine>, <date>).md`, and syncing carries on. An edit wins over a delete.
Majordome never force-pushes. No conflict branches: choosing between branches is a git idea, and
two files are something anyone can read, and the assistant can combine.
