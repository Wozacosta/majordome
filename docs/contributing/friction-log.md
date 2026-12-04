# Friction log

A papercut is anything in this repository that cost you time and would cost the next person or
agent the same: a command that fails until you know a trick, a check that passes locally and fails
in CI, a doc that sends you to the wrong place, a hook that breaks in a worktree.

## When to file one

- You lost more than a few minutes to it, and nothing you could have read would have saved you.
- You worked around it. A workaround you keep to yourself is the next thread's lost time.

If the fix is small and inside what you are already changing, fix it in the same change and file
nothing. Otherwise finish your task first, then file.

## Where

One issue per papercut, with the `friction` label:

```sh
gh issue create -R Wozacosta/majordome --label friction --title "<what failed, in the words of the error>"
```

Say what you ran, what happened, and what got you past it. Invented details only: the issue is
public. Do not append papercuts to this file or to any shared page, where several threads would
edit the same lines.

## Clearing them

Before starting work on the tooling, read the open ones:
`gh issue list -R Wozacosta/majordome --label friction`. A papercut is closed by the change that
removes it, not by a note explaining the workaround.
