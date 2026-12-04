# 0006: Obsidian is optional and any notes folder works

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Notes and memory

## Context

The notes are a folder of Markdown files, and many such folders are Obsidian vaults. A choice was
needed on whether Majordome requires Obsidian to read the notes, and on whether it requires its own
folder layout or works with the vault a person already has.

## Decision

Obsidian is optional, and any vault works.

- Majordome shows notes and images itself.
- An "Open in Obsidian" button is there for people who use it.
- The vault stays Obsidian-compatible.
- A built-in editor comes later.
- Folder roles (inbox, daily, projects…) come from config in `.majordome/`, not from fixed folder
  names.
- Links are standard markdown links, and Obsidian's `[[wiki links]]` resolve the way Obsidian does.
- Images go in `attachments/` next to the note.

## Consequences

- A person who never installs Obsidian can read their notes in Majordome.
- A person who uses Obsidian keeps using it on the same folder, so Majordome has to follow
  Obsidian's conventions for links and images instead of defining its own.
- A vault with other folder names needs its roles named in the config in `.majordome/`.

**Changed since:** the built-in editor exists. Since 0.10.7 a Markdown note opened in Notes has an
**Edit** button (`CHANGELOG.md`, "Notes can be edited";
`apps/web/src/components/majordome/NoteSourceEditor.tsx`).
The "Open in Obsidian" button became a button beside the note's name that opens it in Obsidian, in
an editor installed on the computer, or in the default app for its kind. It shows only when the
notes are on the computer in use, so not on the phone (`CHANGELOG.md`, "Open a note in another
app").
