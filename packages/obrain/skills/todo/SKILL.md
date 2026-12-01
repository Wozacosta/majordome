---
name: todo
description: Task manager built into the brain. Add, list, complete, and prioritize todos. Stores them in To-dos.md at the brain root. Trigger on "todo", "add task", "what's on my plate", "mark done", or any task management request.
---

# To-dos

The task list is `To-dos.md` at the brain root. An unchecked box anywhere else in the notes
(a project's log, today's daily note) is a to-do too: include those when you list them.

If an older `todo.md` is still there, move its tasks into `To-dos.md` (same sections), tell
the user, and delete `todo.md` once it's empty.

## Format

To-dos.md uses this structure:

```markdown
# To-dos

## Now
[Top priority. Do these today or they slip.]

- [ ] Task description `#project-name` `@person` `!due:YYYY-MM-DD`
- [ ] Another task `#client-work`

## Next
[On deck. Do these when Now is clear.]

- [ ] Something coming up `#research`

## Waiting
[Blocked on someone or something else.]

- [ ] Waiting on reply from @name about X `#project`

## Someday
[Ideas and low-priority items. Review weekly.]

- [ ] Nice-to-have thing
```

Tags are optional but useful:
- `#project-name` — links to a project folder
- `@person` — who's involved or blocking
- `!due:YYYY-MM-DD` — hard deadline

## Commands

Respond to these naturally:

**"todo"** or **"what's on my plate"**
→ Read To-dos.md. Show a clean summary grouped by section.
   Highlight anything overdue (past !due: date).
   Count: X active, Y waiting, Z someday.

**"add todo: [description]"** or **"I need to [thing]"**
→ Add to the right section (Now by default, unless they say otherwise).
   Infer tags from context if obvious (e.g. if we're discussing a project).
   If a due date is mentioned, add !due: tag.

**"done: [description]"** or **"finished [thing]"**
→ Find the matching todo, mark it `[x]`, move it to a `## Done` section
   at the bottom with today's date.

**"bump [description]"** or **"this is urgent now"**
→ Move a task from Next/Someday up to Now.

**"drop [description]"** or **"forget about [thing]"**
→ Remove the task entirely. Don't archive it.

**"clean up todos"**
→ Review all todos. Flag anything that's been sitting in Now for 7+ days.
   Suggest moving stale items to Next or Someday.
   Remove completed items older than 2 weeks from the Done section.

**"plan today"** or **"what should I focus on"**
→ Read To-dos.md + today's daily note.
   Pick the top 3 tasks from Now based on deadlines and importance.
   Suggest a focus order.

## Cross-references

When adding todos that relate to a project:
- Check if projects/[name]/ exists
- If it does, mention the connection

When completing todos:
- If it's related to a project, note it in today's daily note

## Creating To-dos.md

If To-dos.md doesn't exist when the user asks for todos:
1. Create it with the template above (empty sections)
2. Ask: "Brain is clean — what's on your mind? I'll capture it."

## Behavior rules

- Apps (Majordome's To-dos page, a phone) add a task as a plain `- [ ]` line at the end of
  the file. When you find one below `## Done` or outside any section, move it under Now.
- Never silently reorder the user's list. Ask first.
- Keep the file clean. No metadata junk, no timestamps on every line.
- Dates only appear in !due: tags and the Done section.
- If the user adds something vague ("do the thing"), ask for one clarifying sentence.
