import { useAtomValue } from "@effect/atom-react";
import {
  type AtomCommandResult,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/shell";
import { EnvironmentId, type MajordomeReadyTopic, ProjectId, ThreadId } from "@t3tools/contracts";
import * as Haptics from "expo-haptics";
import { msg } from "gt-react-native";
import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";

import { AppText as Text } from "../components/ui/AppText";
import { Button } from "../components/ui/Button";
import * as Dialog from "../components/ui/Dialog";
import { Menu } from "../components/ui/Menu";
import { RowPressable } from "../components/ui/RowPressable";
import { useSelectWorkspaceDetail } from "../features/layout/workspace/useSelectWorkspaceDetail";
import { THREAD_LIST_V2_ROW_CONTENT_CLASS_NAME } from "../features/threads/thread-list-v2-row-appearance";
import { m } from "../i18n/messages";
import { cn } from "../lib/cn";
import { scopedThreadKey } from "../lib/scopedEntities";
import { getComposerDraftSnapshot, setComposerDraftText } from "../state/use-composer-drafts";
import { useThreadShells } from "../state/entities";
import { useEnvironmentQuery } from "../state/query";
import { serverEnvironment } from "../state/server";
import { useAtomCommand } from "../state/use-atom-command";
import { chatRowLabel, topicLine, topicMenuActions } from "./chat.logic";
import { ChatListLabel, ChatRowContent, TopicSymbolView } from "./ChatRow";
import { majordomeEnvironment } from "./state";
import type { FinishedTopic, TopicRow } from "./today.logic";
import { routineChats, routinesKnown } from "./routine.logic";
import { todayStoreAtom, updateTodayStore } from "./todayStore";
import { placeTopics } from "./topic.logic";
import { TONE_COLORS, TOPIC_SYMBOLS, type ChatTopics } from "./topicFaces";
import { useVault } from "./useVault";

/** The conversations of closed topics, which the chat list leaves out. */
export function useDoneTopicThreadIds(): ReadonlySet<string> {
  const { finished } = useVault(useAtomValue(todayStoreAtom));
  return new Set(finished.flatMap((topic) => (topic.threadId === null ? [] : [topic.threadId])));
}

const NO_ROUTINES: ReadonlyArray<string> = [];
const NO_READY_TOPICS: ReadonlyArray<MajordomeReadyTopic> = [];
/** What `busy` holds while a topic the owner named is being made. */
const NEW_TOPIC = "new-topic";

/**
 * The topics for the Chats list: which ride on a chat's row, which are listed apart, which are
 * done, and how to open one or change it.
 */
export function useChatListTopics(
  threads: ReadonlyArray<EnvironmentThreadShell>,
  searchQuery: string,
): ChatTopics {
  const store = useAtomValue(todayStoreAtom);
  const { vault, topics, finished, readyTopics, routinePreviews } = useVault(store);
  const tasks = useEnvironmentQuery(
    vault === null
      ? null
      : serverEnvironment.scheduledTasksLive({ environmentId: vault.environmentId, input: {} }),
  );
  // Every computer's chats: a routine that ran on another computer before it moved here is still
  // the same routine, one row with its runs folded under it.
  const routineOf = routineChats(
    routinesKnown(tasks.data?.tasks ?? null, store?.routines),
    threads.map((thread) => ({
      id: String(thread.id),
      title: thread.title,
      createdBy: thread.source.createdBy,
    })),
  );
  // The rows only redraw when which chats are a routine's changes.
  const routineKey = JSON.stringify([...routineOf]);
  const routineOfStable = useMemo(
    () => new Map(JSON.parse(routineKey) as ReadonlyArray<readonly [string, string]>),
    [routineKey],
  );
  const hiddenRoutines = store?.hiddenRoutines ?? NO_ROUTINES;
  const selectDetail = useSelectWorkspaceDetail();
  const openTopic = useAtomCommand(majordomeEnvironment.openTopic);
  const updateTopic = useAtomCommand(majordomeEnvironment.updateTopic, { reportFailure: false });
  const createTopic = useAtomCommand(majordomeEnvironment.createTopic, { reportFailure: false });
  const suggestTopicFolder = useAtomCommand(majordomeEnvironment.suggestTopicFolder, {
    reportFailure: false,
  });
  const removeTopic = useAtomCommand(majordomeEnvironment.removeTopic, { reportFailure: false });
  const deleteTopicWithNotes = useAtomCommand(majordomeEnvironment.deleteTopicWithNotes, {
    reportFailure: false,
  });
  const summarizeTopicNotes = useAtomCommand(majordomeEnvironment.summarizeTopicNotes, {
    reportFailure: false,
  });
  const backUpNow = useAtomCommand(majordomeEnvironment.backUpNow, { reportFailure: false });
  const undoVaultRun = useAtomCommand(majordomeEnvironment.undoVaultRun, {
    reportFailure: false,
  });
  const canCreate = useAtomValue(
    majordomeEnvironment.createTopic.permissionAtom(vault?.environmentId ?? null),
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [unfolded, setUnfolded] = useState<ReadonlySet<string>>(new Set());
  const toggleSideChats = (topicId: string) =>
    setUnfolded((current) => {
      const next = new Set(current);
      if (!next.delete(topicId)) next.add(topicId);
      return next;
    });
  const environmentId = vault?.environmentId;
  const listedThreadIds = new Set(
    threads.flatMap((thread) =>
      thread.environmentId === environmentId && thread.archivedAt === null
        ? [String(thread.id)]
        : [],
    ),
  );
  const placed = placeTopics(topics, listedThreadIds, searchQuery);
  const orderKey = topics.map((topic) => topic.id).join("\n");
  // Chats change far more often than where the topics go; the rows only redraw when that does.
  const placedKey = JSON.stringify({ byThread: [...placed.byThread], apart: placed.apart });
  const { byThread, apart } = useMemo(() => {
    const parsed = JSON.parse(placedKey) as {
      readonly byThread: ReadonlyArray<readonly [string, TopicRow]>;
      readonly apart: ReadonlyArray<TopicRow>;
    };
    return { byThread: new Map(parsed.byThread), apart: parsed.apart };
  }, [placedKey]);

  const show = (threadId: string, carry?: string) => {
    if (vault === null) return;
    const words = carry === undefined ? "" : getComposerDraftSnapshot(carry).text.trim();
    if (carry !== undefined && words !== "") {
      const key = scopedThreadKey(
        EnvironmentId.make(String(vault.environmentId)),
        ThreadId.make(threadId),
      );
      const waiting = getComposerDraftSnapshot(key).text.trimEnd();
      setComposerDraftText(key, waiting === "" ? words : `${waiting}\n${words}`);
      setComposerDraftText(carry, "");
    }
    selectDetail({
      name: "Thread",
      params: { environmentId: String(vault.environmentId), threadId },
    });
  };
  // A topic never opened on this server has no conversation yet; the server starts it.
  const start = async (topicId: string, sideChat: boolean, carry?: string) => {
    if (vault === null || busy !== null) return;
    await startNow(topicId, sideChat, carry);
  };
  const startNow = async (topicId: string, sideChat: boolean, carry?: string) => {
    if (vault === null) return;
    setBusy(topicId);
    const result = await openTopic({
      environmentId: vault.environmentId,
      input: {
        projectId: ProjectId.make(vault.projectId),
        topicId,
        ...(sideChat ? { sideChat: true } : {}),
      },
    });
    setBusy(null);
    if (result._tag === "Success") show(String(result.value.threadId), carry);
  };
  const setFinished: ChatTopics["setFinished"] = async (topic, done) => {
    if (vault === null || busy !== null) return;
    setBusy(topic.id);
    const result = await updateTopic({
      environmentId: vault.environmentId,
      input: { projectId: ProjectId.make(vault.projectId), topicId: topic.id, finished: done },
    });
    setBusy(null);
    if (result._tag !== "Success") {
      Dialog.alert(
        done ? `Could not close ${topic.title}` : `Could not reopen ${topic.title}`,
        "Check that your computer can be reached, then try again.",
      );
      return;
    }
    if (!done) return;
    Dialog.alert(
      `${topic.title} is closed`,
      "Its notes and its conversation are kept. Reopen it from Closed topics, at the bottom of this list.",
      [{ text: "Undo", onPress: () => void setFinished(topic, false) }, { text: "OK" }],
    );
  };

  type Named = { readonly id: string; readonly title: string };
  const unreachable = m(msg("Check that your computer can be reached, then try again."));
  const target = (topic: Named) => ({
    environmentId: vault!.environmentId,
    input: { projectId: ProjectId.make(vault!.projectId), topicId: topic.id },
  });

  const removeNow = async (topic: Named, withNotes: boolean) => {
    if (vault === null) return;
    const failed = (result: AtomCommandResult<unknown, unknown>) => {
      if (result._tag === "Success") return false;
      const error = squashAtomCommandFailure(result);
      Dialog.alert(
        m(msg("Could not remove {title}", { title: topic.title })),
        error instanceof Error && error.message !== "" ? error.message : unreachable,
      );
      return true;
    };
    setBusy(topic.id);
    if (!withNotes) {
      const result = await removeTopic(target(topic));
      setBusy(null);
      failed(result);
      return;
    }
    const result = await deleteTopicWithNotes(target(topic));
    setBusy(null);
    if (failed(result) || result._tag !== "Success") return;
    const commit = result.value.undoCommit;
    Dialog.alert(
      m(msg("{title} and its notes are deleted", { title: topic.title })),
      undefined,
      commit === null
        ? [{ text: m(msg("OK")) }]
        : [
            { text: m(msg("Undo")), onPress: () => void bringBack(topic, commit) },
            { text: m(msg("OK")) },
          ],
    );
  };

  const bringBack = async (topic: Named, commit: string) => {
    if (vault === null) return;
    const result = await undoVaultRun({
      environmentId: vault.environmentId,
      input: { projectId: ProjectId.make(vault.projectId), commit },
    });
    if (result._tag === "Success" && result.value.status === "undone") return;
    Dialog.alert(
      m(msg("Could not bring {title} back", { title: topic.title })),
      m(msg("On your computer, open What it did and choose “Undo this”.")),
    );
  };

  /** Says what the notes hold before anything is deleted; `backedUp` once a backup was just made. */
  const confirmDeleteNotes = (
    topic: Named,
    loss: { readonly summary: string | null; readonly otherFiles: number },
    backedUp: boolean,
  ) => {
    const parts = [
      loss.summary === null
        ? null
        : `${m(msg("You would lose:"))}\n${loss.summary
            .split("\n")
            .map((line) => `• ${line}`)
            .join("\n")}`,
      loss.otherFiles === 0
        ? null
        : loss.otherFiles === 1
          ? m(msg("1 file kept with the notes goes too."))
          : m(msg("{count} files kept with the notes go too.", { count: loss.otherFiles })),
      backedUp ? m(msg("Your notes were backed up just now.")) : null,
    ].filter((part) => part !== null);
    Dialog.alert(
      m(msg("Delete the notes of {title}?", { title: topic.title })),
      parts.length === 0
        ? m(msg("Its folder is deleted with everything in it."))
        : parts.join("\n\n"),
      [
        {
          text: m(msg("Delete notes")),
          style: "destructive",
          onPress: () => void removeNow(topic, true),
        },
        ...(backedUp
          ? []
          : [{ text: m(msg("Back up first")), onPress: () => void backUpFirst(topic, loss) }]),
        { text: m(msg("Cancel")), style: "cancel" as const },
      ],
    );
  };

  const backUpFirst = async (topic: Named, loss: Parameters<typeof confirmDeleteNotes>[1]) => {
    if (vault === null) return;
    setBusy(topic.id);
    const result = await backUpNow({
      environmentId: vault.environmentId,
      input: { projectId: ProjectId.make(vault.projectId) },
    });
    setBusy(null);
    const status = result._tag === "Success" ? result.value : null;
    const copied =
      status !== null &&
      (status.remote?.backedUp === true ||
        status.peer?.inStep === true ||
        (status.folder?.lastBackupAt ?? null) !== null ||
        (status.drive?.lastBackupAt ?? null) !== null);
    if (copied) {
      confirmDeleteNotes(topic, loss, true);
      return;
    }
    Dialog.alert(
      m(msg("No backup was made")),
      status === null
        ? unreachable
        : m(msg("Set one up on your computer: Settings, then Back up my brain.")),
    );
  };

  const askDeleteNotes = async (topic: Named) => {
    if (vault === null) return;
    setBusy(topic.id);
    const result = await summarizeTopicNotes(target(topic));
    setBusy(null);
    confirmDeleteNotes(
      topic,
      result._tag === "Success" ? result.value : { summary: null, otherFiles: 0 },
      false,
    );
  };

  const remove: ChatTopics["remove"] = (topic) => {
    if (vault === null || busy !== null) return;
    Dialog.alert(
      m(msg("Remove {title} from your topics?", { title: topic.title })),
      m(msg("Its notes are kept, and its chats stay in this list.")),
      [
        { text: m(msg("Remove topic")), onPress: () => void removeNow(topic, false) },
        {
          text: m(msg("Remove and delete its notes…")),
          style: "destructive",
          onPress: () => void askDeleteNotes(topic),
        },
        { text: m(msg("Cancel")), style: "cancel" },
      ],
    );
  };

  const addReady = async (ready: MajordomeReadyTopic, opens: boolean) => {
    if (vault === null || busy !== null) return;
    setBusy(ready.id);
    const result = await createTopic({
      environmentId: vault.environmentId,
      input: {
        projectId: ProjectId.make(vault.projectId),
        title: ready.title,
        folder: ready.folder,
        createFolder: !ready.existing,
        readyMade: ready.id,
      },
    });
    if (result._tag === "Success") {
      void Haptics.selectionAsync();
      if (opens) await startNow(result.value.id, false);
      else setBusy(null);
      return;
    }
    setBusy(null);
    Dialog.alert(
      `Could not add ${ready.title}`,
      "Check that your computer can be reached, then try again.",
    );
  };

  /** A topic the owner names: its notes go where the computer suggests, as on the computer. */
  const createNamed = async (title: string, carry?: string) => {
    const name = title.trim();
    if (vault === null || busy !== null || name === "") return;
    setBusy(NEW_TOPIC);
    const projectId = ProjectId.make(vault.projectId);
    const place = await suggestTopicFolder({
      environmentId: vault.environmentId,
      input: { projectId, title: name },
    });
    const result =
      place._tag === "Success"
        ? await createTopic({
            environmentId: vault.environmentId,
            input: {
              projectId,
              title: name,
              folder: place.value.folder,
              createFolder: !place.value.existing,
            },
          })
        : null;
    if (result !== null && result._tag === "Success") {
      void Haptics.selectionAsync();
      await startNow(result.value.id, false, carry);
      return;
    }
    setBusy(null);
    Dialog.alert(
      `Could not add ${name}`,
      "Check that your computer can be reached, then try again.",
    );
  };

  const askNew: ChatTopics["askNew"] = (carry) =>
    Dialog.prompt({
      title: "New topic",
      message: TOPICS_INTRO,
      placeholder: "Lisbon trip",
      initialValue: "",
      confirmText: "Add",
      onConfirm: (title) => void createNamed(title, carry),
    });

  const setRoutineHidden: ChatTopics["setRoutineHidden"] = (title, hidden) => {
    updateTodayStore((current) => {
      const others = (current.hiddenRoutines ?? []).filter((name) => name !== title);
      return { ...current, hiddenRoutines: hidden ? [...others, title] : others };
    });
    if (!hidden) return;
    // The way back is on another page, so say where it is and offer it here.
    Dialog.alert(
      m(msg("{title} is hidden from Chats", { title })),
      m(msg("It keeps running, and its chats are kept. Show it again from Today, under Routines.")),
      [
        { text: m(msg("Undo")), onPress: () => setRoutineHidden(title, false) },
        { text: m(msg("OK")) },
      ],
    );
  };

  return {
    byThread,
    apart,
    order: orderKey === "" ? NO_ROUTINES : orderKey.split("\n"),
    finished,
    ready: canCreate ? readyTopics : NO_READY_TOPICS,
    addReady: (ready, opens = false) => void addReady(ready, opens),
    canCreate,
    askNew,
    total: topics.length + finished.length,
    busy,
    unfolded,
    toggleSideChats,
    routineOf: routineOfStable,
    routinePreviews,
    hiddenRoutines,
    setRoutineHidden,
    rows: topics,
    open: (topic, carry) =>
      topic.threadId === null ? void start(topic.id, false, carry) : show(topic.threadId, carry),
    startSideChat: (topic) => void start(topic.id, true),
    setFinished: (topic, done) => void setFinished(topic, done),
    remove,
  };
}

/** A topic with no row among the chats yet: nothing was said in it on this computer. */
function TopicRowView(props: { readonly topic: TopicRow; readonly topics: ChatTopics }) {
  const { topic, topics } = props;
  const opening = topics.busy === topic.id;
  const line = opening ? ({ words: "Opening…", tone: "plain" } as const) : topicLine(topic, null);
  const label = chatRowLabel({ title: topic.title, topic: true, line, time: null });
  return (
    <Menu
      accessibilityLabel={label}
      actions={topicMenuActions([], topic.title)}
      onPressAction={({ nativeEvent }) => {
        if (nativeEvent.event === "topic-side-chat") topics.startSideChat(topic);
        if (nativeEvent.event === "topic-finish") topics.setFinished(topic, true);
        if (nativeEvent.event === "topic-remove") topics.remove(topic);
      }}
      shouldOpenOnLongPress
    >
      <RowPressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint="Opens the topic's conversation. Touch and hold for more."
        accessibilityState={{ busy: opening, disabled: topics.busy !== null }}
        className="bg-screen"
        disabled={topics.busy !== null}
        onPress={() => topics.open(topic)}
      >
        <View className={THREAD_LIST_V2_ROW_CONTENT_CLASS_NAME}>
          <ChatRowContent
            title={topic.title}
            symbol={TOPIC_SYMBOLS[topic.icon ?? "hash"]}
            color={TONE_COLORS[topic.tone ?? "amber"]}
            line={line}
            time={null}
          />
        </View>
      </RowPressable>
    </Menu>
  );
}

/** Topics with no conversation yet, drawn among the pinned ones at their place in the order. */
export function MajordomeTopicRows(props: {
  readonly rows: ReadonlyArray<TopicRow>;
  readonly topics: ChatTopics;
}) {
  return props.rows.map((topic) => (
    <TopicRowView key={topic.id} topic={topic} topics={props.topics} />
  ));
}

/** Above the chats: the topics that have no row among them yet. */
export function MajordomeTopicsSection(props: {
  readonly topics: ChatTopics;
  readonly hasChatsBelow: boolean;
  readonly searching: boolean;
  /** The list draws these topics itself, among the ones that have a conversation. */
  readonly drawnInList: boolean;
}) {
  const { topics } = props;
  if (topics.apart.length === 0 || props.drawnInList) return null;
  return (
    <View>
      {topics.apart.map((topic) => (
        <TopicRowView key={topic.id} topic={topic} topics={topics} />
      ))}
      {props.hasChatsBelow && !props.searching ? <ChatListLabel>Recent</ChatListLabel> : null}
    </View>
  );
}

function DoneTopicRow(props: { readonly topic: FinishedTopic; readonly topics: ChatTopics }) {
  const { topic, topics } = props;
  return (
    <View className={cn(THREAD_LIST_V2_ROW_CONTENT_CLASS_NAME, "flex-row items-center gap-3")}>
      <Text
        accessibilityLabel={`${topic.title}, topic, closed`}
        className="flex-1 text-base text-foreground-muted"
        numberOfLines={2}
      >
        {topic.title}
      </Text>
      <Button
        label="Reopen"
        accessibilityLabel={`Reopen ${topic.title}`}
        loading={topics.busy === topic.id}
        disabled={topics.busy !== null}
        onPress={() => topics.setFinished(topic, false)}
      />
    </View>
  );
}

/** Under the chats: the closed topics, folded away until asked for, each with a way back. */
export function MajordomeDoneTopics(props: { readonly topics: ChatTopics }) {
  const { topics } = props;
  const [expanded, setExpanded] = useState(false);
  if (topics.finished.length === 0) return null;
  const count = topics.finished.length;
  return (
    <View>
      <RowPressable
        accessibilityRole="button"
        accessibilityLabel={`Closed topics, ${count}`}
        accessibilityState={{ expanded }}
        className="bg-screen"
        onPress={() => setExpanded((value) => !value)}
      >
        <View className="min-h-[44px] flex-row items-center gap-2.5 px-5">
          <Text className="text-xs font-t3-medium text-foreground-tertiary">
            {`Closed topics · ${count}`}
          </Text>
          <View className="h-px flex-1 bg-border" />
          <Text className="text-xs font-t3-medium text-foreground-tertiary">
            {expanded ? "Hide" : "Show"}
          </Text>
        </View>
      </RowPressable>
      {expanded
        ? topics.finished.map((topic) => (
            <DoneTopicRow key={topic.id} topic={topic} topics={topics} />
          ))
        : null}
    </View>
  );
}

/** What a topic is, for someone who has none: said once, over the ready-made ones. */
export const TOPICS_INTRO =
  "A topic keeps one ongoing subject in a single chat, with its own notes.";

/** "New topic": asks for a name, then opens the topic's chat. `carry` names a draft it takes. */
function NewTopicChip(props: { readonly topics: ChatTopics; readonly carry?: string }) {
  const { topics } = props;
  if (!topics.canCreate) return null;
  const making = topics.busy === NEW_TOPIC;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="New topic"
      accessibilityState={{ busy: making, disabled: topics.busy !== null }}
      disabled={topics.busy !== null}
      onPress={() => topics.askNew(props.carry)}
      className={cn(
        "min-h-[40px] flex-row items-center gap-2 rounded-full border border-dashed border-border px-3.5 active:opacity-60",
        topics.busy !== null && !making && "opacity-50",
      )}
    >
      <TopicSymbolView
        name={making ? "ellipsis" : "plus"}
        size={15}
        tintColorClassName="accent-icon-muted"
      />
      <Text className="text-[15px] text-foreground">New topic</Text>
    </Pressable>
  );
}

function ReadyTopicChips(props: {
  readonly topics: ChatTopics;
  readonly centered?: boolean;
  /** Go to the topic's chat once it is added, where no list would show it arrive. */
  readonly opens?: boolean;
}) {
  const { topics } = props;
  return (
    <View className={cn("flex-row flex-wrap gap-2", props.centered && "justify-center")}>
      <NewTopicChip topics={topics} />
      {topics.ready.map((ready) => (
        <Pressable
          key={ready.id}
          accessibilityRole="button"
          accessibilityLabel={`Add the topic ${ready.title}`}
          accessibilityHint={ready.description}
          accessibilityState={{ busy: topics.busy === ready.id, disabled: topics.busy !== null }}
          disabled={topics.busy !== null}
          onPress={() => topics.addReady(ready, props.opens)}
          className={cn(
            "min-h-[40px] flex-row items-center gap-2 rounded-full border border-border bg-grouped-card px-3.5 active:opacity-60",
            topics.busy !== null && topics.busy !== ready.id && "opacity-50",
          )}
        >
          <TopicSymbolView
            name={topics.busy === ready.id ? "ellipsis" : TOPIC_SYMBOLS[ready.icon]}
            size={15}
            tintColorClassName="accent-icon-muted"
          />
          <Text className="text-[15px] text-foreground">{ready.title}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Home with no chat and no topic, when topics are on offer; the ask box under it starts a chat. */
export function MajordomeFirstTopics(props: { readonly topics: ChatTopics }) {
  return (
    <View className="items-center">
      <Text textRole="title" className="text-center font-t3-bold text-foreground">
        Start a topic
      </Text>
      <Text
        textRole="body"
        className="mt-2 text-center font-sans leading-normal text-foreground-muted"
      >
        {TOPICS_INTRO}
      </Text>
      <View className="mt-5">
        <ReadyTopicChips topics={props.topics} centered />
      </View>
    </View>
  );
}

/** Over home's chats while the notes have no topic at all: the ready-made ones, each opening its chat. */
export function MajordomeHomeFirstTopics(props: { readonly topics: ChatTopics }) {
  const { topics } = props;
  if (topics.total > 0 || !topics.canCreate) return null;
  return (
    <View className="gap-2.5 px-5 pb-3">
      <Text className="text-xs font-t3-medium text-foreground-tertiary">Start a topic</Text>
      <ReadyTopicChips topics={topics} opens />
    </View>
  );
}

/** Under a new chat's heading: the topics, each taking what was typed into its own conversation. */
export function MajordomeNewChatTopics(props: { readonly draftKey: string | null }) {
  const topics = useChatListTopics(useThreadShells(), "");
  if (topics.rows.length === 0 && !topics.canCreate) return null;
  return (
    <View className="flex-row flex-wrap justify-center gap-2 pt-4">
      <NewTopicChip
        topics={topics}
        {...(props.draftKey === null ? {} : { carry: props.draftKey })}
      />
      {topics.rows.map((topic) => (
        <Pressable
          key={topic.id}
          accessibilityRole="button"
          accessibilityLabel={`Continue in ${topic.title}`}
          accessibilityState={{ busy: topics.busy === topic.id, disabled: topics.busy !== null }}
          disabled={topics.busy !== null}
          onPress={() => topics.open(topic, props.draftKey ?? undefined)}
          className={cn(
            "min-h-[40px] flex-row items-center gap-2 rounded-full border border-border bg-grouped-card px-3.5 active:opacity-60",
            topics.busy !== null && topics.busy !== topic.id && "opacity-50",
          )}
        >
          <TopicSymbolView
            name={topics.busy === topic.id ? "ellipsis" : TOPIC_SYMBOLS[topic.icon ?? "hash"]}
            size={15}
            tintColor={topic.tone ? TONE_COLORS[topic.tone] : undefined}
            tintColorClassName={topic.tone ? undefined : "accent-icon-muted"}
          />
          <Text className="text-[15px] text-foreground">{topic.title}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Under the chats: the ready-made topics not added yet, folded away until asked for. */
export function MajordomeMoreTopics(props: { readonly topics: ChatTopics }) {
  const { topics } = props;
  const [expanded, setExpanded] = useState(false);
  if (!topics.canCreate) return null;
  return (
    <View>
      <RowPressable
        accessibilityRole="button"
        accessibilityLabel="Add a topic"
        accessibilityState={{ expanded }}
        className="bg-screen"
        onPress={() => setExpanded((value) => !value)}
      >
        <View className="min-h-[44px] flex-row items-center gap-2.5 px-5">
          <Text className="text-xs font-t3-medium text-foreground-tertiary">Add a topic</Text>
          <View className="h-px flex-1 bg-border" />
          <Text className="text-xs font-t3-medium text-foreground-tertiary">
            {expanded ? "Hide" : "Show"}
          </Text>
        </View>
      </RowPressable>
      {expanded ? (
        <View className="px-5 pb-3 pt-1">
          <ReadyTopicChips topics={topics} />
        </View>
      ) : null}
    </View>
  );
}
