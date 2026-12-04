# 0027: Routines, the inbox watcher and their limits

- **Status:** accepted
- **Date:** 2026-11-15
- **Area:** Always-on

v1: routines and an inbox watcher, posting to the feed. The Majordome app is the main way in.
Telegram, email and other channels come in v2.

**Default routines**, created when a vault is opened, on by default and editable in a Routines
screen: "Start my day" daily at 8:00, "Review my week" Sundays at 18:00, "Digest my inbox" when
files land in the inbox, "Tidy my memory" nightly at 3:30. Built on T3's scheduled tasks, with a turn cap each.
Routines and one-time reminders are created and changed by talking to the assistant, beside the
list on the Routines screen; the scheduled-task form is T3 mode only.

**Inbox watcher:** waits for 2 minutes without new files, then starts one run for the batch.

**"Start my day" and "Review my week" run in Auto** (the provider approves routine actions and
asks for risky ones), or auto-accept edits where the provider or a policy ceiling has no Auto.
"Digest my inbox" auto-accepts edits, since it reads files from outside the vault.

Unattended runs can read and write the vault and read the web. A shell, Tier B, and any outward
action (sending email, posting) need approval.

Approvals go to a queue and send a push. With no answer they are denied after a timeout (24h).

Each server uses its own provider logins. **Limits, not money** (providers don't report cost the
same way): an unattended run stops after 20 minutes of work (time waiting for the owner doesn't
count), and a vault starts at most 20 unattended runs a day, then routines pause until tomorrow
with one notification. Both are set in Routines and stored in `.majordome/config.json`. "Run now"
is never capped.

**One runner, chosen explicitly.** `.majordome/runner` names the server that runs routines and the
inbox watcher. Moving it is one button; if it is offline, the Overview says so. No heartbeat (it
would commit every few minutes through git) and no automatic takeover in v1.
