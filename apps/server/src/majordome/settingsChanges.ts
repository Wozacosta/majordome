/**
 * The changes an agent can ask for in Majordome's settings, and for each one whether it just
 * happens, waits for the owner's yes, or is the owner's alone. `SETTING_CHANGE_RULES` is the one
 * place that decides; the tool's description, the service and the tests read it.
 */

import {
  MAJORDOME_PRIVATE_DOCUMENT_NAME_MAX,
  MajordomeRoutineLimits,
  MajordomeTopicIcon,
  TrimmedNonEmptyString,
} from "@t3tools/contracts";
import { formatAppScreenLink } from "@t3tools/shared/appScreenLinks";
import * as Schema from "effect/Schema";

/** One struct for every change that is its name alone, which keeps the advertised schema small. */
const NamedChange = Schema.Struct({
  type: Schema.Literals([
    "back_up_now",
    "turn_backup_syncing_on",
    "turn_backup_syncing_off",
    "remove_folder_backup",
    "disconnect_google_drive",
    "forget_github_sign_in",
    "run_routines_here",
    "sign_in_github",
    "sign_in_google",
    "sign_in_ai",
    "set_backup_passphrase",
    "add_private_document",
    "pair_phone",
    "set_up_always_on_server",
    "turn_on_notifications",
    "keep_or_remove_skill",
  ]),
});

export const MajordomeSettingChange = Schema.Union([
  NamedChange,
  Schema.Struct({ type: Schema.Literal("set_routine_limits"), ...MajordomeRoutineLimits.fields }),
  Schema.Struct({
    type: Schema.Literal("create_topic"),
    title: TrimmedNonEmptyString,
    /** Relative to the notes folder; made when it does not exist. */
    folder: TrimmedNonEmptyString,
  }),
  Schema.Struct({
    type: Schema.Literal("update_topic"),
    topicId: TrimmedNonEmptyString,
    title: Schema.optionalKey(TrimmedNonEmptyString),
    icon: Schema.optionalKey(
      Schema.NullOr(MajordomeTopicIcon).annotate({ description: "Null picks one from the title." }),
    ),
  }),
  Schema.Struct({
    type: Schema.Literal("reorder_topics"),
    topicIds: Schema.Array(TrimmedNonEmptyString).annotate({
      description: "Every topic id, in the new order.",
    }),
  }),
  Schema.Struct({
    type: Schema.Literal("remove_topic"),
    topicId: TrimmedNonEmptyString,
    deleteNotes: Schema.optionalKey(
      Schema.Boolean.annotate({
        description:
          "Also deletes the topic's folder and every note in it. Only when the owner asked.",
      }),
    ),
  }),
  Schema.Struct({
    type: Schema.Literal("bring_notes_into"),
    fromProjectId: TrimmedNonEmptyString.annotate({
      description:
        "The `id` of one of `otherNotesFolders`. Its topics, with their notes and conversations, come into this conversation's notes folder, and it is then archived.",
    }),
  }),
  Schema.Struct({
    type: Schema.Literal("move_routine"),
    routineId: TrimmedNonEmptyString.annotate({
      description: "The routine's `scheduledTaskId`.",
    }),
    topicId: Schema.NullOr(TrimmedNonEmptyString).annotate({
      description:
        "The topic whose conversation gets its results. Null: a conversation of its own.",
    }),
  }),
  Schema.Struct({
    type: Schema.Literal("remove_private_document"),
    name: Schema.String.check(
      Schema.isMinLength(1),
      Schema.isMaxLength(MAJORDOME_PRIVATE_DOCUMENT_NAME_MAX),
    ),
  }),
]);
export type MajordomeSettingChange = typeof MajordomeSettingChange.Type;

export type SettingChangeRule =
  /** Done at once. */
  | { readonly risk: "free" }
  /** Done only after the owner allows it on a card; `detail` is what the card says it means. */
  | { readonly risk: "approval"; readonly detail: string }
  /** Never done by an agent: the answer is that only the owner `does` it, and `where`. */
  | { readonly risk: "owner_only"; readonly does: string; readonly where: string };

/** Where the owner does it, with a link the app opens that screen from. */
const inSettings = (label: string, pathname: `/settings/${string}`) =>
  `Settings, then ${formatAppScreenLink(label, pathname)}`;

const BACKUP = inSettings("Back up my brain", "/settings/backup");

export const SETTING_CHANGE_RULES: {
  readonly [Type in MajordomeSettingChange["type"]]: SettingChangeRule;
} = {
  back_up_now: { risk: "free" },
  turn_backup_syncing_on: { risk: "free" },
  create_topic: { risk: "free" },
  update_topic: { risk: "free" },
  reorder_topics: { risk: "free" },
  move_routine: { risk: "free" },
  // The limits cap what Majordome does on its own, so it never moves them by itself.
  set_routine_limits: {
    risk: "approval",
    detail:
      "This changes how many routines Majordome may run each day and how long one may take. Higher limits can use more of your AI plan.",
  },
  turn_backup_syncing_off: {
    risk: "approval",
    detail:
      "Notes are still saved on this computer, but new changes stop reaching the online backup until syncing is turned on again.",
  },
  remove_folder_backup: {
    risk: "approval",
    detail:
      "No new encrypted copies are written to the backup folder. The copies already there stay, and you still need your passphrase to open them: Majordome forgets it unless Google Drive copies use it.",
  },
  disconnect_google_drive: {
    risk: "approval",
    detail:
      "No new copies go to Google Drive, and Majordome's access to it is withdrawn. Connecting again needs a new Google sign-in.",
  },
  forget_github_sign_in: {
    risk: "approval",
    detail:
      "Majordome can no longer send notes to GitHub from this computer until you sign in again. The notes already on GitHub stay.",
  },
  remove_topic: {
    risk: "approval",
    detail:
      "The topic leaves the sidebar. Its folder and notes stay, and its conversation moves to the recent chats.",
  },
  bring_notes_into: {
    risk: "approval",
    detail:
      "Nothing in these notes is written over: a topic whose name or folder is already taken gets a new one. The other folder is then archived, which hides it and deletes nothing. Bring it back in Settings, Notes folders.",
  },
  remove_private_document: {
    risk: "approval",
    detail: "The document is deleted from Majordome for good. This cannot be undone.",
  },
  run_routines_here: {
    risk: "approval",
    detail:
      "Routines and the inbox watcher run on this computer from now on, and stop on the one that ran them once it hears of the move.",
  },
  sign_in_github: { risk: "owner_only", does: "sign in to GitHub", where: BACKUP },
  sign_in_google: { risk: "owner_only", does: "sign in to Google Drive", where: BACKUP },
  sign_in_ai: {
    risk: "owner_only",
    does: "sign in to Claude or another AI",
    where: inSettings("AI accounts", "/settings/providers"),
  },
  set_backup_passphrase: {
    risk: "owner_only",
    does: "choose a backup folder or its passphrase",
    where: BACKUP,
  },
  add_private_document: {
    risk: "owner_only",
    does: "add a private document",
    where: inSettings("Private documents", "/settings/private-documents"),
  },
  pair_phone: {
    risk: "owner_only",
    does: "set up a phone",
    where: inSettings("Phone & notifications", "/settings/phone"),
  },
  set_up_always_on_server: {
    risk: "owner_only",
    does: "set up or remove a server of their own",
    where: inSettings("Your servers", "/settings/always-on"),
  },
  // A skill steers later runs, so an agent never approves its own or drops one.
  keep_or_remove_skill: {
    risk: "owner_only",
    does: "keep or remove a skill",
    where: inSettings("Skills", "/settings/skills"),
  },
  turn_on_notifications: {
    risk: "owner_only",
    does: "let a device get notifications",
    where: `${inSettings("Phone & notifications", "/settings/phone")}, on that device`,
  },
};

const typesWith = (risk: SettingChangeRule["risk"]) =>
  Object.entries(SETTING_CHANGE_RULES)
    .filter(([, rule]) => rule.risk === risk)
    .map(([type]) => `\`${type}\``)
    .join(", ");

/** The part of the tool's description that sorts every change by what happens when it is asked. */
export const SETTING_CHANGES_GUIDE = [
  `Done at once: ${typesWith("free")}.`,
  `Shows the owner a card to allow first: ${typesWith("approval")}.`,
  `Never done for them, the answer says where they do it: ${typesWith("owner_only")}.`,
].join(" ");
