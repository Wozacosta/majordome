# Keep the map small

**Open this when** you are about to add a rule, a warning or a paragraph to `AGENTS.md`.

`AGENTS.md` is loaded whole into every agent session, whatever the task. Each line added there is
paid for by every session that did not need it, and a long file is one nobody reads to the end. So
it stays a map: what Majordome is, the rules that do harm when broken once, and where the rest is.
A check holds it to 20 lines and a size limit (`scripts/check-docs-map.mjs`).

Where new text goes instead:

- A rule that is Majordome's own: a page in this folder, starting with "Open this when", and a row
  in the [table](./README.md).
- Why something is built the way it is: a [decision](../decisions/README.md).
- How to do something: [docs/contributing](../contributing/README.md), or a runbook in
  `docs/operations`.
- Something that exists and can be reused: a row in
  [What already exists](../contributing/primitives.md).

A rule earns a line in `AGENTS.md` only when breaking it once does harm that cannot be undone. When
you add one, take another out or shorten it: the limit does not move.
