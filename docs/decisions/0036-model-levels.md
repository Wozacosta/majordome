# 0036: Three model levels, not a model list

- **Status:** accepted
- **Date:** 2026-11-25
- **Area:** AI accounts

**Choosing the model again.** Done 2026-11-25, as three levels, not a model list (the
owner's shape): Quick for the small jobs Majordome does itself (titles, key facts,
summaries, drawings), Everyday for chats and routines, Powerful when the owner asks for
it in a chat. Each kind of AI account has its own three models
(`packages/shared/src/majordomeModelLevels.ts`): they are found by family (haiku, sonnet,
opus; luna, sol, astra; flash, argon, carbon), so a newer version is picked up without a
change, and an account with no such family uses its own default for all three. The owner
can give a level another model in Settings, AI accounts. Quick and Everyday are kept in
settings T3 Code already reads (`textGenerationModelSelection`, `defaultModelSelection`),
so titles, the phone and every other reader follow; only Powerful is a new setting. The
message box on the computer shows the level and changes it; the phone's "Which AI" lists
the levels above the full list. New chats start on Everyday whatever the last chat was
on; before, they followed the last chat's model. Not done: a level's options (thinking
effort) and a level per routine. A routine runs in its own chat, so its level is changed
in that chat's message box.

The defaults follow what each maker recommends, read on 2026-11-25:

- ChatGPT (Codex): Luna, Sol, Astra. OpenAI's
  [models page](https://learn.chatgpt.com/docs/models?surface=app) says Sol "for everyday
  coding, writing", Astra "for demanding work", Luna "most efficient".
- Gemini (Antigravity): Flash, Argon, Carbon. Google's
  [Choose a model](https://antigravity.google/docs/models/) retires Argon and 3.8 Flash on
  2026-11-30; after that the same rows give an older Flash, Hydrogen ("fast, everyday") and
  Carbon. Whether Neon ranks above Carbon is not stated there, so Carbon stays first.
- Cursor: Composer, Auto, then its Grok 4 flagship, from
  [Available models](https://cursor.com/help/models-and-usage/available-models).
- Kiro: Haiku, Auto, Opus, by its credit prices
  ([Available models](https://kiro.dev/docs/models/available-models/)): Auto is the
  baseline, Haiku a fraction of it, Opus about twice.
- Grok Build: its own default for Everyday and Powerful, a "fast" variant for Quick. No
  official list was found; `grok models` prints the account's.
- Muse has one model family, so all three levels are its default. OpenCode, Pi and fx
  resell other makers' models and are read by the same family names.

**Keeping it current (2026-11-25).** The table is data, `majordome-model-levels.json` beside
the code that ships the same copy. A server downloads it from the repository's `main`
once an hour and keeps it only when it is well formed and its date is newer; it sends its
table to the apps with the rest of its settings, so the computer, the phone and the
server agree. A change to the table therefore needs a push, not a release. A weekly
GitHub job compares the table with T3 Code's list of current models and opens an issue
when a current model is at no level or a level has no current model; it changes nothing
itself. Cursor, Kiro and Grok Build are not in that list and are checked by hand.
