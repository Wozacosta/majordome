# 0036: Three model levels, not a model list

- **Status:** accepted
- **Date:** 2026-11-25
- **Area:** AI accounts

## Context

The owner had to be able to choose the model again. A list of model names is the usual answer.
The owner's shape was three levels instead.

## Decision

Majordome asks for a level, not a model (done 2026-11-25). There are three:

- **Quick** for the small jobs Majordome does itself: titles, key facts, summaries, drawings.
- **Everyday** for chats and routines.
- **Powerful** when the owner asks for it in a chat.

How it behaves:

- Each kind of AI account has its own three models (`packages/shared/src/majordomeModelLevels.ts`).
  They are found by family (haiku, sonnet, opus; luna, sol, astra; flash, argon, carbon), so a
  newer version is picked up without a change. An account with no such family uses its own default
  for all three.
- The owner can give a level another model in Settings, AI accounts.
- Quick and Everyday are kept in settings T3 Code already reads (`textGenerationModelSelection`,
  `defaultModelSelection`), so titles, the phone and every other reader follow. Only Powerful is a
  new setting.
- The message box on the computer shows the level and changes it. The phone's "Which AI" lists the
  levels above the full list.
- New chats start on Everyday whatever the last chat was on. Before, they followed the last chat's
  model.
- A routine runs in its own chat, so its level is changed in that chat's message box.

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

How the table of defaults is kept current is its own decision:
[0049-model-level-table-is-data.md](./0049-model-level-table-is-data.md).

## Consequences

Titles, the phone and every other reader of T3 Code's two settings follow the levels with no
change of their own. A new version of a model in a known family needs no change either.

A new chat no longer follows the last chat's model.

Not done: a level's options (thinking effort) and a level per routine.

**Changed since:** Mistral has a row of its own (Small and Ministral, Medium, Large), and the
ChatGPT, Gemini and Cursor rows have fallback families
(`packages/shared/src/majordomeModelLevels.ts`, table dated 2026-11-29). On the phone, the message box shows the chat's level and offers the three
levels, and "Which AI" starts with the AI, then its three levels, then "Other models" with only
that AI's models. On the computer, with more than one AI signed in, the message box button also
changes the AI (`CHANGELOG.md`, 0.10.100 and the entry "The phone's message box says
'Everyday'").
