# 0015: What the assistant has is given and drawn by the server

- **Status:** accepted
- **Date:** 2026-11-26
- **Area:** Notes and memory

## Context

The owner asks in a chat what the assistant knows, can do or can reach. An assistant asked about
itself otherwise answers from belief. The first version let the assistant draw the answer, and it
made three lists in boxes that changed with each ask.

## Decision

Asked in a chat what it knows, can do or can reach, the assistant calls `describe_setup`
(2026-11-26). The server gives the facts, and the server also draws them, as a map with the chat
in the middle.

- The facts are the notes it loaded, kept skills, this AI account's connections, saved keys and
  private documents by name.
- The assistant adds what only it knows: its own tools, and the page's few words in the owner's
  language.
- The assistant shows the page with `html_render`, the one tool every provider adapter knows shows
  a page. That tool reads a page the server drew whatever the chat itself may read.
- A box opens onto what is behind it: the start of a loaded note, what a skill or a key is for.
  Those texts are in the page only, which is the owner's screen. The assistant's answer from the
  tool stays names only.

Since 0.10.78 the icon in a chat's header opens the same map without a turn of the assistant
(`majordome.drawChatSetup`): nothing in it needs a model. The assistant's own tools are then the
ones its last session reported when it started (Claude lists them; other providers do not, and the
box is left out), named by kind.

## Consequences

- The map looks the same at each ask, because the assistant does not draw it.
- The assistant never receives the text of a loaded note or what a key is for through this tool,
  only names.
- Opened from the header, the map costs no message and no model.

**Changed since:** for an AI that does not report its tools, the box is no longer left out. The
map then shows the kinds of tools Majordome hands every AI (`MAJORDOME_TOOLS`), and the AI's own
tools, such as files and commands, are left for it to name. Reported tools are also kept per AI
account, so a chat that has not run since the server started shows what its account's other chats
were given. Seen in `apps/server/src/majordome/sessionTools.ts` and `drawChatSetup` in
`apps/server/src/majordome/chatSetup.ts`.
