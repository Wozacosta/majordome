# Control: test from a terminal

`vp run control <command>` is one place to check this checkout, run a throwaway copy of the app,
ask it something and see which release each server runs. It is written for agents as much as
people: every command prints plain text and exits non-zero when what it checks is wrong. The code
is [scripts/control.ts](../../scripts/control.ts).

```sh
vp run control doctor                      # Node, packages, hooks, private terms, disk, dev URLs
vp run control up                          # a throwaway copy with the free replay assistant
vp run control up --real-ai                # ... with this Mac's signed-in AI accounts (Haiku)
vp run control up --new-owner              # ... with no AI yet, as a new owner meets it
vp run control status                      # is a copy up, where, from which checkout
vp run control pair                        # a fresh sign-in link for a browser tab
vp run control ask "What is on my list?"   # a chat in the copy's notes folder; prints the answer
vp run control request GET /api/projects --contains '"notes"'
vp run control health                      # this Mac's install and every Fly server vs the latest tag
vp run control health --version v0.10.120 https://example.org majordome-example
vp run control down                        # stop the copy and delete its files
```

## The copy

`up` runs [scripts/first-run/start.ts](../../scripts/first-run/start.ts) with `nice`, in the
background, on its own home under `$TMPDIR/majordome-control`, and waits until it answers. It never
touches the installed app or your notes. It prints the address, a sign-in link and the copy's notes
folder: two notes, committed, already added as a project. `ask` and `request` work on that folder.

- **One copy on this Mac at a time.** `up` refuses while one runs and says which checkout started
  it. `down` stops only that process group, never anything by name.
- **Replay** (the default) costs nothing: `ask` replays the `showcase` turn. Use it for screens.
- **Real AI** keeps your `HOME`, so the AI accounts signed in on this Mac answer. `ask` uses Haiku
  unless you pass `--provider <id> --model <slug>`. It costs a little; use it when the change is
  about what a model does, such as a new assistant tool.
- **New owner** has no AI and no notes folder: the Welcome page as a new owner sees it.
- `ask` prints the path of any page the assistant showed with `html_render`.
- `down` deletes the copy's home and the folder Claude kept for its notes; `--keep` leaves them.

## What it does not replace

- [Scenarios](../operations/majordome-scenarios.md) and [first-run tests](../operations/first-run-tests.md)
  prove a flow in CI. Control is for looking and asking while you work.
- [Evals](../../evals/README.md) measure how models read Majordome's text over many runs.
- `health` reads the version each server reports. It cannot tell a commit, only a release.
