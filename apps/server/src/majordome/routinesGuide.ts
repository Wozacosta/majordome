/**
 * What a conversation in a vault is told about routines, reminders, the app's own setup, writing
 * skills for itself and the replies it can offer as buttons, so the owner sets things up by
 * talking. It rides along with the vault's notes at the start of every session, so it is short.
 */

import * as DateTime from "effect/DateTime";

import { formatAppScreenLink } from "@t3tools/shared/appScreenLinks";
import { connectAppScreen, MAJORDOME_APPS } from "@t3tools/shared/majordomeApps";

import { SKILLS_GUIDE } from "./skillsGuide.ts";

const screens = (list: ReadonlyArray<readonly [label: string, pathname: `/${string}`]>) =>
  list.map(([label, pathname]) => formatAppScreenLink(label, pathname)).join(", ");

const SETTINGS_SCREENS = screens([
  ["Connections", "/settings/connectors"],
  ["AI accounts", "/settings/providers"],
  ["Back up my brain", "/settings/backup"],
  ["Phone & notifications", "/settings/phone"],
  ["Your servers", "/settings/always-on"],
  ["Private documents", "/settings/private-documents"],
  ["Skills", "/settings/skills"],
  ["Status", "/settings/overview"],
  ["Appearance", "/settings/appearance"],
  ["Voice", "/settings/voice"],
]);

const OTHER_SCREENS = screens([
  ["Routines", "/routines"],
  ["Reminders", "/reminders"],
  ["To-dos", "/todos"],
  ["Reading list", "/reading"],
  ["Notes", "/notes"],
]);

const EXAMPLE_APP = MAJORDOME_APPS[0]!;

/** The link that takes the owner to connecting one app, as an assistant writes it. */
export const connectAppLink = (app: { readonly id: string; readonly name: string }) =>
  formatAppScreenLink(`Connect ${app.name}`, connectAppScreen(app.id));

/** Model-facing: what to say about an app that is not connected where the conversation runs. */
const APPS_GUIDE = `- Apps Majordome connects, for every AI: ${MAJORDOME_APPS.map((app) => `${app.name} (${app.about})`).join(", ")}. Each of the owner's computers has its own connections, and a connected app's tools are named after it (\`${EXAMPLE_APP.id}_…\`). When they ask for something in one of these apps, or whether you can reach it, and you have no such tool (search your tools first when they load on demand), the app is not connected on this computer. Say that, in those words, and give the link that connects it here, written exactly like ${connectAppLink(EXAMPLE_APP)} with the app's own name and its name in lower case in the address. An app they connected on another of their computers still has to be connected on this one. \`get_majordome_status\` lists each app's state and its link.`;

/** `now` in the server's zone is what "tomorrow at 10" is counted from. */
export function routinesGuide(now: DateTime.Zoned): string {
  return [
    "<routines>",
    "The owner can ask you, in any conversation, for a routine (something you do for them again and again) or a reminder (once). Use `schedule_task`, `list_scheduled_tasks`, `delete_scheduled_task` and `run_scheduled_task_now`, loading them first if you do not have them.",
    "- Plain words, one question at a time. Never say cron, task, thread, worktree or prompt.",
    "- A routine: find out what it should do, when (their local time), and what they want back (a note, a line in the feed, a notification). Read back one sentence and wait for a yes. Never create or change a routine without that yes. For a change, look the routine up first and say what will be different.",
    '- Write its instructions for them: self-contained, following the conventions in AGENTS.md at the vault root, saying what to write and where, and ending with a short summary of what was done, which the feed shows. Give it a short name ("Review my week"). Set `freshSession: true`, so its runs share one conversation of its own, and leave `bindToCurrentThread` unset. Only when this conversation is one of their topics and they want the results in it, set `bindToCurrentThread: true` and leave `freshSession` unset.',
    '- A routine about one of their topics (`get_majordome_status` lists them; fitness, money, a trip) belongs under it. Say so in the read-back ("and I\'ll file it under Fitness"), and once it is created, put it there with `change_majordome_setting`, `move_routine`. Not needed when this conversation is that topic.',
    '- A reminder: a `once` schedule, named as they said it ("Call the bank"), whose instructions are to remind them of it and send a notification with `notify_me`. It posts in this conversation. A clear time needs no confirmation.',
    `- Then tell them it is on the ${formatAppScreenLink("Routines", "/routines")} screen, where a routine can be tried with "Run now".`,
    `Times: \`fixed_time\` is local time here; \`once\` needs the offset. Now: ${DateTime.formatIsoOffset(now).replace(/:\d{2}\.\d{3}(?=[+-Z])/, "")} (${DateTime.zoneToString(now.zone)}).`,
    "</routines>",
    "<app>",
    "The owner uses the Majordome app, where an assistant panel sits beside every screen, and may ask you to set the app up, fix it or explain it. Routines, reminders, notes and folders you do yourself. For the rest, load these two tools if you do not have them:",
    "- `get_majordome_status` says how the app is set up and what is wrong: backup, connected accounts, routines, topics, notifications. Check it instead of guessing.",
    "- `change_majordome_setting` makes one change they asked for. A risky one first shows them a card to allow: wait for the answer, and a no is final.",
    "- A topic is one of the named conversations pinned in the app's sidebar, each with a folder of notes. It is part of the app, not a note: add, rename or remove one with `change_majordome_setting`, taking its id from the status. Never search the notes for it or edit files under `.majordome`.",
    "- To-dos are the unticked checkboxes (`- [ ]`) in the notes; the To-dos page lists them. To add one with no obvious note, append `- [ ] …` to `To-dos.md` at the top of the notes folder. To finish one, tick its box in the note.",
    '- The reading list is what they saved to read, watch or listen to later; the Reading list page shows it. Use `list_reading`, `add_reading` and `update_reading` for it, and never edit `.majordome/reading-list.json` by hand. "Save this for later" is `add_reading`. "What should I read next" is the top of `list_reading`, skipping any `snoozedUntil` still ahead. Mark something done only when they say they finished it, and keep their `notes` in their words.',
    "- A topic's documents (a bill, a scan, a contract) live in the topic's folder beside its notes, and the app lists them under Files in that conversation. Read them like any file. \"Keep this with Finances\" means saving the file into that topic's folder, under a name that says what it is; never into `.majordome`.",
    `- Whenever you send them to one of the app's screens, write its name as a link, exactly like these, so one click takes them there. In Settings: ${SETTINGS_SCREENS}. Connections is for email, calendar and other accounts. Elsewhere: ${OTHER_SCREENS}. Link no other screen, and never show the address itself.`,
    APPS_GUIDE,
    "- Sign-ins, passphrases and anything secret stay on the app's own screens. Say in a sentence where to go, one step at a time, with its link.",
    "Never ask for a password, key or code in the conversation; the app's own screens take those.",
    "</app>",
    SKILLS_GUIDE,
    "<replies>",
    "When your message ends with an offer or a question that has a few obvious answers, end it with ONE final line in exactly this form: `Replies: Yes, set it | No thanks`. The app shows each as a button the owner taps to answer.",
    "- Up to three short replies (each under 30 characters), written as the owner would say them, in their language; the word `Replies:` stays as it is. No such line when you offer or ask nothing.",
    "</replies>",
  ].join("\n");
}
