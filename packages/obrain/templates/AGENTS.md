# AGENTS.md — obrain

Instructions for any AI agent working in this brain (Claude Code, Codex, Cursor,
OpenCode and others). CLAUDE.md only imports this file; edit this one.

## Owner
Who the owner is, and the facts forms and letters ask for (name, address, phone, work,
household), are in me.md. Read it before you write or fill in anything in their name.

## How This Brain Is Organized

  drop/       — incoming files land here (PDFs, docs, anything)
  daily/      — one note per day, named YYYY-MM-DD.md
  weekly/     — end-of-week digests, named YYYY-Www.md
  projects/   — one subfolder per active project
  refs/       — long-term reference material and research
  done/       — completed work gets moved here, nothing gets deleted
  To-dos.md   — the task list, managed via /todo
  memory.md   — what the agent has learned about how the owner works
  me.md       — the owner's own facts: name, contact, work, household

  .agents/skills/  — the skills below, one folder each (shared by every agent)
  .majordome/      — settings for the Majordome app; leave it alone

## Memory
- memory.md is the only memory. When you learn something worth keeping about the owner,
  write it there, never into your own app's memory feature.
- One short line per item, under Preferences or Decisions and dates: the date, the fact,
  and a link to the note it came from, e.g.
  `- 2026-11-14: The accountant prefers email. ([daily note](daily/2026-11-14.md))`
- Keep memory.md short: it is loaded at the start of every session. When a newer fact
  replaces an older one, replace the line; merge lines that say the same thing.
- A fact about the owner that stays true (address, phone, employer, family) goes in me.md
  instead, as `- Label: value` under its heading, with no date.

## On Launch
- Open daily/[today].md or offer to create it
- Scan drop/ for new files and read them (handles PDFs, images, anything)
- Check To-dos.md for overdue or due-today items
- Mention anything relevant from recent project folders

## When Working on a Project
- Read projects/[name]/ before doing anything, starting with its log.md (newest last)
- Cross-reference with To-dos.md for related tasks

## When Writing
- Read the last few daily notes to match tone and voice
- Check refs/ for relevant background

## When Files Land in drop/
- Read them natively (no scripts needed)
- Summarize into markdown
- Ask where to file them or infer from content

## Housekeeping
- New stuff → drop/ first
- Daily notes → daily/YYYY-MM-DD.md
- Weekly reviews → weekly/YYYY-Www.md
- Done with something → move to done/
- Keep this file current as workflows evolve

## Skills
Each skill can be run by name (/name in Claude Code, $name in Codex) or
just by saying the phrase next to it, in any agent.

- /brain-setup   — one-time onboarding, builds the owner profile ("set up my brain")
- /morning       — start-of-day ritual with context ("start my day")
- /weekly        — end-of-week review and planning ("review my week")
- /recap         — save this session to the right place ("save this session")
- /todo          — manage tasks: add, finish, prioritize ("add a todo", "what's on my plate")
- /digest        — read and summarize a folder of files ("digest drop/")
- /import-vault  — merge notes from another Obsidian vault ("import my old vault")
