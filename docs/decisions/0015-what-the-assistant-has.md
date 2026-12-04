# 0015: What the assistant has, drawn on request

- **Status:** accepted
- **Date:** 2026-11-26
- **Area:** Notes and memory

**What the assistant has, drawn on request** (2026-11-26). Asked in a chat what it knows, can do
or can reach, the assistant calls `describe_setup`. The server gives the facts (the notes it
loaded, kept skills, this AI account's connections, saved keys and private documents by name),
because an assistant asked about itself otherwise answers from belief. The server also draws
them, as a map with the chat in the middle: the first version let the assistant draw, and it
made three lists in boxes that changed with each ask. The assistant adds what only it knows,
its own tools and the page's few words in the owner's language, and shows the page with
`html_render`, the one tool every provider adapter knows shows a page; that tool reads a page
the server drew whatever the chat itself may read. A box opens onto what is behind it: the
start of a loaded note, what a skill or a key is for. Those texts are in the page only, which
is the owner's screen; the assistant's answer from the tool stays names only. Since 0.10.78 the icon in a chat's header
opens the same map without a turn of the assistant (`majordome.drawChatSetup`): nothing in it
needs a model. The assistant's own tools are then the ones its last session reported when it
started (Claude lists them; other providers do not, and the box is left out), named by kind.
