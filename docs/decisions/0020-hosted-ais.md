# 0020: Which AIs a hosted server offers

- **Status:** accepted
- **Date:** 2026-11-29
- **Area:** Servers and sync

**Which AIs a hosted server offers (2026-11-29).** A paid server offers only the AIs whose
makers clearly allow use on a server someone else sells: Claude and Mistral. OpenAI asks for
approval before a paid or remotely hosted app uses ChatGPT, and Gemini is left out. Nothing else
either: no Cursor, and no agent from the ACP Registry, which could be ChatGPT again. A server made
from an invite, and one the owner runs, offer all four. The broker sets `MAJORDOME_HOSTED_KIND`
(`paid` or `invite`) when it makes the server; one with none, made before, counts as an invite.
The server reports no account of an AI it does not offer, so every client follows without a
rule of its own. No hosted server keeps a Claude token pasted from `claude setup-token`:
Anthropic does not let a platform collect or store Claude sign-in tokens. Sign in to Claude,
which completes on Claude's own page, stays.
