# Majordome

Majordome is an unofficial fork of [T3 Code](https://github.com/pingdotgg/t3code) for a second brain, not affiliated with or endorsed by T3 Tools Inc.
This file is a map, not the docs, and a check caps it at 20 lines. Each rule below is the short form: open its page before you act on it.

- **Look first.** Several threads work here at once: `git fetch origin`, read `~/.t3/projects/servo/.plans/` and search the other threads before you design or say what the app can do. [More](docs/principles/look-first.md)
- **Invented details only.** Examples, tests, docs and commit messages never hold the owner's own details, not even masked. Never skip the hooks. [More](docs/principles/invented-details-only.md)
- **Every AI account, never one.** Claude, ChatGPT, Gemini and Mistral on every surface; never "Claude plan". [More](docs/principles/every-ai-account.md)
- **Every visible change brings its changelog**, and a line in `docs/vs-t3-code.md` when T3 Code lacks it. [More](docs/principles/changelog-with-it.md)
- **Ship it yourself:** finished work goes to `main` and out, with no pull request; end by saying what is live where. [More](docs/principles/ship-it-yourself.md)
- **Look at your UI change** in a throwaway copy (`vp run control up`), never with `vp run dev`. [More](docs/principles/look-at-your-ui-change.md)
- **Never** kill a process by pattern, write to the live install (`~/.majordome/userdata`, `~/.t3/userdata`), or set `VITE_HTTP_URL` or `VITE_WS_URL`. [More](docs/contributing/t3-code-guide.md#the-three-ways-to-hurt-yourself)
- **Before you call it done:** cover [every surface](docs/contributing/t3-code-guide.md#hit-every-surface) and run `vp run check:changed`, the one local gate ([Verifying](docs/contributing/t3-code-guide.md#verifying)).

## Where the rest is

- [docs/principles/](docs/principles/README.md): one page per rule above and a few more, each with when to open it.
- [docs/contributing/](docs/contributing/README.md): setup, tests, [what already exists](docs/contributing/primitives.md) and where its code lives, where to file a papercut. Read [T3 Code's guide](docs/contributing/t3-code-guide.md) there before your first change; a principle wins where they disagree.
- [docs/decisions/](docs/decisions/README.md): why Majordome is built this way. A new decision is a new numbered file.
- [docs/README.md](docs/README.md): user guides, internals and runbooks.
