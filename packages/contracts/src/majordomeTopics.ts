import * as Schema from "effect/Schema";

import { ProjectId, ThreadId, TrimmedNonEmptyString } from "./baseSchemas.ts";

/** The icons a topic can wear in the sidebar. */
export const MAJORDOME_TOPIC_ICONS = [
  "hash",
  "dumbbell",
  "footprints",
  "wallet",
  "receipt",
  "bitcoin",
  "plane",
  "heart-pulse",
  "book-open",
  "languages",
  "briefcase",
  "home",
  "utensils",
  "music",
  "code",
  "pen-line",
  "users",
  "leaf",
  "car",
  "lightbulb",
  "shirt",
  "shopping-bag",
  "film",
  "camera",
  "palette",
  "gamepad",
  "paw-print",
  "atom",
  "calendar",
  "gift",
  "trophy",
  "newspaper",
  "wrench",
] as const;
export const MajordomeTopicIcon = Schema.Literals(MAJORDOME_TOPIC_ICONS);
export type MajordomeTopicIcon = typeof MajordomeTopicIcon.Type;

/**
 * One of the owner's long-running topics, as `.majordome/topics.json` in the vault stores it.
 * `folder` is vault-relative and holds the topic's notes, including its running `log.md`.
 */
export const MajordomeVaultTopic = Schema.Struct({
  id: TrimmedNonEmptyString,
  title: TrimmedNonEmptyString,
  folder: TrimmedNonEmptyString,
  /**
   * Chosen by the owner, or by a model when the title and folder name none of the icons. Without
   * one, the sidebar picks one from the title and folder.
   */
  icon: Schema.optional(MajordomeTopicIcon),
  /** Set once the owner marked the topic as finished; it then leaves the sidebar's list. */
  finishedAt: Schema.optional(Schema.String),
});
export type MajordomeVaultTopic = typeof MajordomeVaultTopic.Type;

/** The gist of a message: one plain line, cut short. */
export const MajordomeTopicMessagePreview = Schema.Struct({
  author: Schema.Literals(["you", "agent"]),
  text: Schema.String,
});
export type MajordomeTopicMessagePreview = typeof MajordomeTopicMessagePreview.Type;

/** Where a topic stands, as the assistant last wrote it at the top of the topic's log. */
export const MajordomeTopicStanding = Schema.Struct({
  /** A few plain lines: where things are now and what comes next. */
  text: Schema.String,
  /** When the log was last changed. */
  updatedAt: Schema.optional(Schema.String),
});
export type MajordomeTopicStanding = typeof MajordomeTopicStanding.Type;

/** A topic as this server sees it: with its conversation here, once it has been opened. */
export const MajordomeTopic = Schema.Struct({
  ...MajordomeVaultTopic.fields,
  /** This server's thread for the topic; null until the topic is first opened here. */
  threadId: Schema.NullOr(ThreadId),
  /** False when the folder has been moved or deleted since. */
  folderExists: Schema.Boolean,
  /** The note to open the folder at in Notes: its log, else its README or index. */
  keyNote: Schema.NullOr(Schema.String),
  /** The conversation's latest message; null before there is one. Absent from older servers. */
  lastMessagePreview: Schema.optional(Schema.NullOr(MajordomeTopicMessagePreview)),
  /** This server's other chats about the topic, oldest first. Absent from older servers. */
  sideThreadIds: Schema.optional(Schema.Array(ThreadId)),
  /** Null when the log says nothing of it yet. Absent from older servers. */
  standing: Schema.optional(Schema.NullOr(MajordomeTopicStanding)),
  /** How many notes the topic's folder holds. Absent from older servers. */
  notesCount: Schema.optional(Schema.Number),
});
export type MajordomeTopic = typeof MajordomeTopic.Type;

/** A folder of the vault that looks like a topic, offered once to start the list. */
export const MajordomeTopicSuggestion = Schema.Struct({
  title: TrimmedNonEmptyString,
  folder: TrimmedNonEmptyString,
});
export type MajordomeTopicSuggestion = typeof MajordomeTopicSuggestion.Type;

/** A ready-made topic "New topic" offers: a folder with starter notes, and often a routine. */
export const MajordomeReadyTopic = Schema.Struct({
  id: TrimmedNonEmptyString,
  title: TrimmedNonEmptyString,
  description: Schema.String,
  icon: MajordomeTopicIcon,
  /** Where its notes would go, vault-relative; `existing` when the owner already has that folder. */
  folder: TrimmedNonEmptyString,
  existing: Schema.Boolean,
  /** The routine that comes with it: its key for `majordome.addReadyRoutine`, and its schedule in words. */
  routine: Schema.optional(
    Schema.Struct({ key: TrimmedNonEmptyString, title: Schema.String, when: Schema.String }),
  ),
});
export type MajordomeReadyTopic = typeof MajordomeReadyTopic.Type;

export const MajordomeTopicsInput = Schema.Struct({
  projectId: ProjectId,
});
export type MajordomeTopicsInput = typeof MajordomeTopicsInput.Type;

export const MajordomeDismissTopicSuggestionsInput = Schema.Struct({
  projectId: ProjectId,
  /** True shows the skipped suggestions again. */
  restore: Schema.optional(Schema.Boolean),
});
export type MajordomeDismissTopicSuggestionsInput =
  typeof MajordomeDismissTopicSuggestionsInput.Type;

export const MajordomeTopicsResult = Schema.Struct({
  isVault: Schema.Boolean,
  /** In the owner's order. */
  topics: Schema.Array(MajordomeTopic),
  /** Empty once the owner has accepted or skipped them. */
  suggestions: Schema.Array(MajordomeTopicSuggestion),
  /** How many suggestions the owner skipped and can ask for again. Absent from older servers. */
  skippedSuggestions: Schema.optional(Schema.Number),
  /** The ready-made topics the owner has not added yet. Absent from older servers. */
  readyTopics: Schema.optional(Schema.Array(MajordomeReadyTopic)),
  /** The vault's folders a topic can use, shallowest first, plumbing left out. */
  folders: Schema.Array(Schema.String),
  /** Where new topic folders go, from the vault's config (`projects` by default). */
  projectsFolder: Schema.String,
  /** This server's conversation behind the Routines screen, once it has been started. */
  routinesThreadId: Schema.optional(Schema.NullOr(ThreadId)),
  /**
   * The gist of each routine's latest reply, by the thread id of the chat it keeps, so a routine's
   * row says what it found. Absent from older servers.
   */
  routinePreviews: Schema.optional(Schema.Record(Schema.String, Schema.String)),
  /**
   * This server's Set-up conversation, the one a phone's Settings opens; null until it is started.
   * Absent from servers that cannot open one.
   */
  setupThreadId: Schema.optional(Schema.NullOr(ThreadId)),
});
export type MajordomeTopicsResult = typeof MajordomeTopicsResult.Type;

export const MajordomeCreateTopicInput = Schema.Struct({
  projectId: ProjectId,
  title: TrimmedNonEmptyString,
  /** Vault-relative. */
  folder: TrimmedNonEmptyString,
  /** Creates the folder, with a short README.md, when it does not exist yet. */
  createFolder: Schema.Boolean,
  /** "Make this a topic": the chat that becomes the topic's conversation. */
  threadId: Schema.optional(ThreadId),
  /** A ready-made topic's id: the folder also gets its starter notes, and the topic its icon. */
  readyMade: Schema.optional(TrimmedNonEmptyString),
});
export type MajordomeCreateTopicInput = typeof MajordomeCreateTopicInput.Type;

export const MajordomeSuggestTopicFolderInput = Schema.Struct({
  projectId: ProjectId,
  title: TrimmedNonEmptyString,
  /** "Make this a topic": the chat, whose first message says more than its title. */
  threadId: Schema.optional(ThreadId),
});
export type MajordomeSuggestTopicFolderInput = typeof MajordomeSuggestTopicFolderInput.Type;

/** Where a new topic's notes could go. Vault-relative; `existing` when the folder is already there. */
export const MajordomeSuggestTopicFolderResult = Schema.Struct({
  folder: Schema.String,
  existing: Schema.Boolean,
});
export type MajordomeSuggestTopicFolderResult = typeof MajordomeSuggestTopicFolderResult.Type;

export const MajordomeUpdateTopicInput = Schema.Struct({
  projectId: ProjectId,
  topicId: TrimmedNonEmptyString,
  title: Schema.optional(TrimmedNonEmptyString),
  folder: Schema.optional(TrimmedNonEmptyString),
  createFolder: Schema.optional(Schema.Boolean),
  /** Null goes back to the icon picked from the title and folder. */
  icon: Schema.optional(Schema.NullOr(MajordomeTopicIcon)),
  /** True marks the topic as finished; false brings it back. Its notes and chat stay either way. */
  finished: Schema.optional(Schema.Boolean),
});
export type MajordomeUpdateTopicInput = typeof MajordomeUpdateTopicInput.Type;

export const MajordomeTopicRefInput = Schema.Struct({
  projectId: ProjectId,
  topicId: TrimmedNonEmptyString,
});
export type MajordomeTopicRefInput = typeof MajordomeTopicRefInput.Type;

/** What deleting a topic's notes would lose. */
export const MajordomeTopicNotesSummary = Schema.Struct({
  /** A few plain lines from a model that read the notes; null when it gave none in time. */
  summary: Schema.NullOr(Schema.String),
  /** The files in the folder that are not notes: documents, pictures. */
  otherFiles: Schema.Number,
});
export type MajordomeTopicNotesSummary = typeof MajordomeTopicNotesSummary.Type;

export const MajordomeDeleteTopicResult = Schema.Struct({
  /** The saved step that deleted the notes, for "Undo this"; null when the notes kept no history. */
  undoCommit: Schema.NullOr(Schema.String),
});
export type MajordomeDeleteTopicResult = typeof MajordomeDeleteTopicResult.Type;

/** Brings another notes folder's topics, with their notes and conversations, into this one. */
export const MajordomeBringNotesInput = Schema.Struct({
  /** The notes folder that receives the topics. */
  projectId: ProjectId,
  /** The notes folder on the same computer whose topics come over; it is archived afterwards. */
  fromProjectId: ProjectId,
});
export type MajordomeBringNotesInput = typeof MajordomeBringNotesInput.Type;

export const MajordomeBringNotesResult = Schema.Struct({
  /** The topics as they now are in the receiving folder, in the order they were brought. */
  topics: Schema.Array(Schema.Struct({ title: Schema.String, folder: Schema.String })),
});
export type MajordomeBringNotesResult = typeof MajordomeBringNotesResult.Type;

export const MajordomeOpenTopicInput = Schema.Struct({
  ...MajordomeTopicRefInput.fields,
  /** Starts another chat about the topic, apart from its conversation. */
  sideChat: Schema.optional(Schema.Boolean),
});
export type MajordomeOpenTopicInput = typeof MajordomeOpenTopicInput.Type;

export const MajordomeSetThreadTopicInput = Schema.Struct({
  projectId: ProjectId,
  threadId: ThreadId,
  /** The topic the chat is listed under; null puts it back among the recent chats. */
  topicId: Schema.NullOr(TrimmedNonEmptyString),
});
export type MajordomeSetThreadTopicInput = typeof MajordomeSetThreadTopicInput.Type;

export const MajordomeReorderTopicsInput = Schema.Struct({
  projectId: ProjectId,
  /** Every topic id, in the new order. Ids it leaves out keep their place at the end. */
  topicIds: Schema.Array(TrimmedNonEmptyString),
});
export type MajordomeReorderTopicsInput = typeof MajordomeReorderTopicsInput.Type;

export const MajordomeOpenRoutinesConversationInput = Schema.Struct({
  projectId: ProjectId,
  /** Starts a new conversation and lets the previous one go to the recent chats. */
  fresh: Schema.optional(Schema.Boolean),
  /** The id a conversation started now gets, so the asking client can keep it out of its lists at once. */
  threadId: Schema.optional(ThreadId),
});
export type MajordomeOpenRoutinesConversationInput =
  typeof MajordomeOpenRoutinesConversationInput.Type;

export const MajordomeOpenSetupConversationInput = Schema.Struct({
  projectId: ProjectId,
});
export type MajordomeOpenSetupConversationInput = typeof MajordomeOpenSetupConversationInput.Type;

const isDateTimeText = Schema.makeFilter((value: string) => !Number.isNaN(Date.parse(value)), {
  expected: "a date and time",
});

/** One message of a conversation moved between computers: the words only. */
export const MajordomeMovedMessage = Schema.Struct({
  role: Schema.Literals(["user", "assistant"]),
  text: Schema.String,
  createdAt: Schema.String.check(isDateTimeText),
});
export type MajordomeMovedMessage = typeof MajordomeMovedMessage.Type;

/** Far past any real conversation: they keep one request from filling the server's disk. */
export const MAJORDOME_MOVED_MESSAGES_MAX = 50_000;
export const MAJORDOME_MOVED_MESSAGE_TEXT_MAX = 1_000_000;

export const MajordomeTopicConversation = Schema.Struct({
  /** Null when the topic has no conversation on this server. */
  threadId: Schema.NullOr(ThreadId),
  messages: Schema.Array(MajordomeMovedMessage),
});
export type MajordomeTopicConversation = typeof MajordomeTopicConversation.Type;

export const MajordomeAdoptTopicConversationInput = Schema.Struct({
  ...MajordomeTopicRefInput.fields,
  /** Names the conversation being moved, so moving it twice gives the same thread. */
  sourceKey: Schema.String.check(Schema.isPattern(/^[A-Za-z0-9:_-]{1,200}$/)),
  messages: Schema.Array(
    Schema.Struct({
      ...MajordomeMovedMessage.fields,
      text: Schema.String.check(Schema.isMaxLength(MAJORDOME_MOVED_MESSAGE_TEXT_MAX)),
    }),
  ).check(Schema.isMaxLength(MAJORDOME_MOVED_MESSAGES_MAX)),
});
export type MajordomeAdoptTopicConversationInput = typeof MajordomeAdoptTopicConversationInput.Type;

export const MajordomeOpenTopicResult = Schema.Struct({
  threadId: ThreadId,
});
export type MajordomeOpenTopicResult = typeof MajordomeOpenTopicResult.Type;

export class MajordomeTopicsError extends Schema.TaggedError<MajordomeTopicsError>()(
  "MajordomeTopicsError",
  {
    message: Schema.String,
    /** Set when this computer's copy of the notes has no topic by that id. */
    reason: Schema.optional(Schema.Literal("topic-missing")),
    cause: Schema.optional(Schema.Defect()),
  },
) {}

export const MajordomeChatKnowledgeInput = Schema.Struct({ threadId: ThreadId });
export type MajordomeChatKnowledgeInput = typeof MajordomeChatKnowledgeInput.Type;

/**
 * What a chat is given of the notes folder before its first message, by name and not by content.
 * Read fresh, so it is what a conversation started now would get.
 */
export const MajordomeChatKnowledgeResult = Schema.Struct({
  /** False when the chat does not work in a notes folder; the rest is then empty. */
  isVault: Schema.Boolean,
  /** The one note every chat starts with; null when it is missing or empty. */
  memory: Schema.NullOr(
    Schema.Struct({
      path: Schema.String,
      /** True when the note is longer than chats load, so its end is left out. */
      cut: Schema.Boolean,
    }),
  ),
  /** The note of the owner's own facts, whose first parts every chat starts with; absent from an older server. */
  me: Schema.optional(Schema.NullOr(Schema.Struct({ path: Schema.String }))),
  /** The daily notes that exist, today's first. */
  dailyNotes: Schema.Array(
    Schema.Struct({ day: Schema.Literals(["today", "yesterday"]), path: Schema.String }),
  ),
  /** The topic the chat belongs to, whose folder it starts with. */
  topic: Schema.NullOr(
    Schema.Struct({ id: Schema.String, title: Schema.String, folder: Schema.String }),
  ),
  /** The open topics it is told about without their notes, in the owner's order. */
  otherTopics: Schema.Array(
    Schema.Struct({
      id: Schema.String,
      title: Schema.String,
      folder: Schema.String,
      /** One line on where it stands; null when its log does not say. */
      standing: Schema.NullOr(Schema.String),
    }),
  ),
});
export type MajordomeChatKnowledgeResult = typeof MajordomeChatKnowledgeResult.Type;

/** The map of what a chat knows, can use and can reach, as a page the chat's own frame shows. */
export const MajordomeChatSetupPage = Schema.Struct({
  attachmentId: Schema.String,
  title: Schema.String,
  height: Schema.Number,
  heights: Schema.optionalKey(Schema.Array(Schema.Tuple([Schema.Number, Schema.Number]))),
});
export type MajordomeChatSetupPage = typeof MajordomeChatSetupPage.Type;
