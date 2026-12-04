import { useAtomValue } from "@effect/atom-react";
import {
  type AtomCommandResult,
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import type {
  EnvironmentId,
  MajordomeReadingItem,
  MajordomeReadingKind,
  MajordomeReadingSubject,
  MajordomeUpdateReadingItemInput,
  ProjectId,
} from "@t3tools/contracts";
import {
  type ReadingFilters,
  READING_KIND_LABELS,
  askAboutReadingMessage,
  filterReadingItems,
  nextReadingItems,
  orderReadingItems,
  presentReadingKinds,
  readingMoreWords,
  readingSnoozeDate,
  readingSubjectOf,
  readingTagCounts,
  readingTimeLeftWords,
  searchReadingItems,
  splitSnoozedReading,
  splitTrashedReading,
  withReadingTag,
} from "@t3tools/shared/majordomeReadingList";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import { Keyboard, Platform, Pressable, View } from "react-native";
import { KeyboardStickyView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { type AppSymbolName, SymbolView } from "../components/ui/AppSymbol";
import { AppText as Text, AppTextInput as TextInput } from "../components/ui/AppText";
import { Button } from "../components/ui/Button";
import { Chip } from "../components/ui/Chip";
import * as Dialog from "../components/ui/Dialog";
import { Menu } from "../components/ui/Menu";
import { RefreshControl } from "../components/ui/RefreshControl";
import { ScreenScrollView as ScrollView } from "../components/ui/ScreenScrollView";
import { SegmentedControl } from "../components/ui/SegmentedControl";
import { Toast } from "../components/ui/Toast";
import { useSelectWorkspaceDetail } from "../features/layout/workspace/useSelectWorkspaceDetail";
import { SettingsScreen } from "../features/settings/components/SettingsScreen";
import { tryOpenWebLink } from "../lib/openExternalUrl";
import { useEnvironmentQuery } from "../state/query";
import { useAtomCommand } from "../state/use-atom-command";
import {
  createNewTaskDraft,
  setComposerDraftText,
  waitForComposerDraftsLoaded,
} from "../state/use-composer-drafts";
import {
  activeReadingFilters,
  readingFilterMenu,
  readingRowChoice,
  readingRowMenu,
  readingRowMeta,
  withReadingFilterChoice,
} from "./reading.logic";
import { takeLinkJustSaved } from "./SaveLinkToReadingList";
import { majordomeEnvironment } from "./state";
import { useTodaySetup } from "./todaySetup";
import { todayStoreAtom } from "./todayStore";
import { useVault } from "./useVault";

export const READING_LIST_TITLE = "Reading list";

type ListView = "next" | "everything";
type Patch = Omit<MajordomeUpdateReadingItemInput, "projectId" | "itemId">;
type Change = (item: MajordomeReadingItem, patch: Patch, failed: string) => Promise<boolean>;

const VIEWS = [
  { value: "next", label: "Next" },
  { value: "everything", label: "Everything" },
] as const;
const NO_FILTERS: ReadingFilters = { kind: null, tag: null, hideFinished: true, subject: null };
const KIND_ICONS: Readonly<Record<MajordomeReadingKind, AppSymbolName>> = {
  article: "doc.text",
  video: "play",
  paper: "doc",
  repo: "chevron.left.forwardslash.chevron.right",
  podcast: "headphones",
  doc: "doc",
  other: "link",
};
const TILE = { width: 56, height: 44, borderRadius: 8 } as const;
const TILE_LARGE = { width: 96, height: 64, borderRadius: 8 } as const;
// The Finished notice leaves by itself, as the one on the computer does.
const UNDO_LASTS_MS = 6_000;

const failureMessage = (result: AtomCommandResult<unknown, unknown>): string | null => {
  if (result._tag !== "Failure" || isAtomCommandInterrupted(result)) return null;
  const error = squashAtomCommandFailure(result);
  return error instanceof Error && error.message !== "" ? error.message : "Try again.";
};

/** The page's own picture when it has one, else an icon for what kind of thing it is. */
function ItemTile(props: { readonly item: MajordomeReadingItem; readonly large?: boolean }) {
  const { item } = props;
  // Keyed by address, so a picture that failed is tried again once the link is looked up anew.
  const [failed, setFailed] = useState<string | null>(null);
  const size = props.large ? "h-16 w-24" : "h-11 w-14";
  const box = props.large ? TILE_LARGE : TILE;
  if (item.image !== undefined && failed !== item.image) {
    return (
      <Image
        source={{ uri: item.image }}
        accessibilityLabel={READING_KIND_LABELS[item.kind]}
        contentFit="cover"
        onError={() => setFailed(item.image ?? null)}
        style={box}
      />
    );
  }
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={READING_KIND_LABELS[item.kind]}
      className={`${size} items-center justify-center rounded-lg bg-subtle`}
    >
      <SymbolView
        name={KIND_ICONS[item.kind]}
        size={props.large ? 22 : 17}
        tintColorClassName="accent-icon-muted"
      />
    </View>
  );
}

/** What a row says under its title: the summary, then the owner's own lines about it. */
function ItemWords(props: {
  readonly item: MajordomeReadingItem;
  readonly subject: MajordomeReadingSubject | undefined;
}) {
  const { item } = props;
  const tags = [props.subject?.name, ...item.tags.map((tag) => `#${tag}`)].filter(
    (part) => part !== undefined,
  );
  return (
    <>
      {item.summary === undefined ? null : (
        <Text textRole="footnote" numberOfLines={3} className="text-foreground-secondary">
          {item.summary}
        </Text>
      )}
      {item.why === undefined ? null : (
        <Text textRole="footnote" className="text-foreground-secondary">
          {`Why: ${item.why}`}
        </Text>
      )}
      {item.progress === undefined ? null : (
        <Text textRole="footnote" className="text-foreground-secondary">
          {`Got to: ${item.progress}`}
        </Text>
      )}
      {item.notes === undefined ? null : (
        <Text textRole="footnote" className="text-foreground-secondary">
          {`Note: ${item.notes}`}
        </Text>
      )}
      {tags.length === 0 ? null : (
        <Text textRole="caption" className="text-foreground-muted">
          {tags.join("  ")}
        </Text>
      )}
    </>
  );
}

interface RowActions {
  readonly canChange: boolean;
  readonly subjects: ReadonlyArray<MajordomeReadingSubject>;
  readonly now: Date;
  readonly onOpen: (item: MajordomeReadingItem) => void;
  readonly onFinish: (item: MajordomeReadingItem) => void;
  readonly onMenu: (item: MajordomeReadingItem, actionId: string) => void;
}

function ItemMenu(props: { readonly item: MajordomeReadingItem; readonly actions: RowActions }) {
  const { item, actions } = props;
  return (
    <Menu
      accessibilityLabel={`More about ${item.title}`}
      actions={readingRowMenu(item, actions.subjects, actions.now)}
      onPressAction={({ nativeEvent }) => actions.onMenu(item, nativeEvent.event)}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`More about ${item.title}`}
        hitSlop={6}
        className="size-9 items-center justify-center active:opacity-60"
      >
        <SymbolView name="ellipsis" size={18} tintColorClassName="accent-icon-muted" />
      </Pressable>
    </Menu>
  );
}

/** One saved thing in the whole list: a touch opens it, the circle finishes it. */
function ItemRow(props: { readonly item: MajordomeReadingItem; readonly actions: RowActions }) {
  const { item, actions } = props;
  const finished = item.doneAt !== undefined;
  const trashed = item.deletedAt !== undefined;
  return (
    <View className="flex-row items-start gap-3 border-b border-border py-3">
      <Pressable
        accessibilityRole={item.url === null ? "text" : "link"}
        accessibilityLabel={item.title}
        disabled={item.url === null}
        onPress={() => actions.onOpen(item)}
        className="min-w-0 flex-1 flex-row items-start gap-3 active:opacity-60"
      >
        <View className={finished || trashed ? "opacity-60" : undefined}>
          <ItemTile item={item} />
        </View>
        <View className="min-w-0 flex-1 gap-1">
          <Text
            numberOfLines={3}
            className={
              finished || trashed
                ? "font-t3-medium text-foreground-muted"
                : "font-t3-medium text-foreground"
            }
          >
            {item.starred === true ? "★ " : ""}
            {item.title}
          </Text>
          <Text textRole="caption" numberOfLines={1} className="text-foreground-muted">
            {readingRowMeta(item, actions.now)}
          </Text>
          <ItemWords item={item} subject={readingSubjectOf(item, actions.subjects)} />
        </View>
      </Pressable>
      {actions.canChange ? (
        <View className="items-center">
          {trashed ? null : (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityLabel={`Finished ${item.title}`}
              accessibilityState={{ checked: finished }}
              hitSlop={6}
              onPress={() => actions.onFinish(item)}
              className="size-9 items-center justify-center active:opacity-60"
            >
              <SymbolView
                name={finished ? "checkmark.circle.fill" : "circle"}
                size={24}
                tintColorClassName={finished ? "accent-primary-text" : "accent-icon"}
              />
            </Pressable>
          )}
          <ItemMenu item={item} actions={actions} />
        </View>
      ) : null}
    </View>
  );
}

/** One of the few things to do next, with its three answers. */
function NextCard(props: {
  readonly item: MajordomeReadingItem;
  readonly actions: RowActions;
  readonly onDoneABit: (item: MajordomeReadingItem) => void;
  readonly onNotNow: (item: MajordomeReadingItem) => void;
}) {
  const { item, actions } = props;
  return (
    <View className="gap-3 rounded-2xl bg-grouped-card p-4">
      <View className="flex-row items-start gap-3">
        <Pressable
          accessibilityRole={item.url === null ? "text" : "link"}
          accessibilityLabel={item.title}
          disabled={item.url === null}
          onPress={() => actions.onOpen(item)}
          className="min-w-0 flex-1 gap-3 active:opacity-60"
        >
          <ItemTile item={item} large />
          <View className="gap-1">
            <Text className="font-t3-bold text-foreground">
              {item.starred === true ? "★ " : ""}
              {item.title}
            </Text>
            <Text textRole="caption" numberOfLines={1} className="text-foreground-muted">
              {readingRowMeta(item, actions.now)}
            </Text>
            <ItemWords item={item} subject={readingSubjectOf(item, actions.subjects)} />
          </View>
        </Pressable>
        {actions.canChange ? <ItemMenu item={item} actions={actions} /> : null}
      </View>
      {actions.canChange ? (
        <View className="flex-row flex-wrap gap-2">
          <Button
            label="Finished"
            tone="primary"
            size="compact"
            onPress={() => actions.onFinish(item)}
          />
          <Button label="Done a bit" size="compact" onPress={() => props.onDoneABit(item)} />
          <Button label="Not now" tone="text" size="compact" onPress={() => props.onNotNow(item)} />
        </View>
      ) : null}
    </View>
  );
}

/** A group under the list that stays folded until it is touched: Snoozed, Trash. */
function FoldedGroup(props: {
  readonly title: string;
  readonly items: ReadonlyArray<MajordomeReadingItem>;
  readonly actions: RowActions;
}) {
  const [open, setOpen] = useState(false);
  if (props.items.length === 0) return null;
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        className="min-h-11 flex-row items-center gap-2 active:opacity-60"
      >
        <SymbolView
          name={open ? "chevron.down" : "chevron.right"}
          size={12}
          tintColorClassName="accent-chevron"
        />
        <Text textRole="footnote" className="font-t3-medium text-foreground-muted">
          {`${props.title} · ${props.items.length}`}
        </Text>
      </Pressable>
      {open
        ? props.items.map((item) => <ItemRow key={item.id} item={item} actions={props.actions} />)
        : null}
    </View>
  );
}

/** The owner's reading list on the phone: what to do next, the whole list, and a box to save to. */
export function MajordomeReadingListScreen() {
  const store = useAtomValue(todayStoreAtom);
  const { vault } = useVault(store);
  const { setup, reach, reconnect } = useTodaySetup(store, vault);
  if (setup !== "ready" || vault === null) {
    return (
      <SettingsScreen title={READING_LIST_TITLE}>
        {setup === "starting" ? null : (
          <Text className="px-5 pt-4 text-foreground-muted">
            {setup === "looking"
              ? "Looking for your notes…"
              : "Your reading list shows here once your notes are set up."}
          </Text>
        )}
      </SettingsScreen>
    );
  }
  return (
    <ReadingList
      environmentId={vault.environmentId}
      projectId={vault.projectId}
      connected={reach === "connected"}
      reconnect={reconnect}
    />
  );
}

function ReadingList(props: {
  readonly environmentId: EnvironmentId;
  readonly projectId: ProjectId;
  readonly connected: boolean;
  readonly reconnect: () => void;
}) {
  const { environmentId, projectId } = props;
  const insets = useSafeAreaInsets();
  const selectDetail = useSelectWorkspaceDetail();
  const list = useEnvironmentQuery(
    majordomeEnvironment.readingItems({ environmentId, input: { projectId } }),
  );
  const mayChange = useAtomValue(majordomeEnvironment.addReadingItem.permissionAtom(environmentId));
  const quiet = { reportFailure: false, reportDefect: false } as const;
  const addItem = useAtomCommand(majordomeEnvironment.addReadingItem, quiet);
  const updateItem = useAtomCommand(majordomeEnvironment.updateReadingItem, quiet);
  const removeItem = useAtomCommand(majordomeEnvironment.removeReadingItem, quiet);
  const restoreItem = useAtomCommand(majordomeEnvironment.restoreReadingItem, quiet);
  const [view, setView] = useState<ListView>(() => (takeLinkJustSaved() ? "everything" : "next"));
  const [filters, setFilters] = useState(NO_FILTERS);
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [adding, setAdding] = useState(false);
  const [pulled, setPulled] = useState(false);
  // What the notice at the bottom says, and the row its Undo brings back.
  const [notice, setNotice] = useState<{
    readonly words: string;
    readonly undo: MajordomeReadingItem | null;
  } | null>(null);
  const [now, setNow] = useState(() => new Date());

  const canChange = mayChange && props.connected;
  const refreshing = pulled && props.connected && list.isPending;
  if (pulled && !refreshing) setPulled(false);

  const say = (words: string, undo: MajordomeReadingItem | null = null) => {
    const said = { words, undo };
    setNotice(said);
    setTimeout(() => setNotice((current) => (current === said ? null : current)), UNDO_LASTS_MS);
  };
  const change: Change = async (item, patch, failed) => {
    const result = await updateItem({
      environmentId,
      input: { projectId, itemId: item.id, ...patch },
    });
    const message = failureMessage(result);
    if (message !== null) Dialog.alert(failed, message);
    return result._tag === "Success";
  };

  const open = (item: MajordomeReadingItem) => {
    if (item.url !== null) void tryOpenWebLink(item.url);
  };
  const finish = async (item: MajordomeReadingItem) => {
    const done = item.doneAt === undefined;
    void Haptics.selectionAsync();
    setNow(new Date());
    if (!(await change(item, { done }, "Could not change it"))) return;
    if (done) say("Finished", item);
  };
  const snooze = async (item: MajordomeReadingItem, patch: Patch, words: string) => {
    const today = new Date();
    setNow(today);
    void Haptics.selectionAsync();
    if (await change(item, patch, "Could not snooze it")) say(words);
  };
  const doneABit = (item: MajordomeReadingItem) =>
    Dialog.prompt({
      title: "Where did you get to?",
      placeholder: "Chapter 3, minute 20…",
      initialValue: item.progress ?? "",
      confirmText: "Save",
      onConfirm: (progress) =>
        void snooze(
          item,
          {
            progress: progress.trim() === "" ? null : progress.trim(),
            snoozedUntil: readingSnoozeDate("tomorrow", new Date()),
          },
          "Back tomorrow",
        ),
    });
  const ask = async (item: MajordomeReadingItem) => {
    try {
      await waitForComposerDraftsLoaded();
    } catch {
      Dialog.alert("Could not start the chat", "Try again.");
      return;
    }
    const draftId = createNewTaskDraft({ environmentId, projectId });
    setComposerDraftText(draftId, askAboutReadingMessage(item));
    selectDetail({ name: "Thread", params: { draft: { environmentId, projectId, draftId } } });
  };
  const menu = (item: MajordomeReadingItem, actionId: string) => {
    const choice = readingRowChoice(actionId);
    if (choice === null) return;
    const ref = { environmentId, input: { projectId, itemId: item.id } };
    switch (choice.kind) {
      case "star":
        return void change(item, { starred: choice.starred }, "Could not change it");
      case "snooze":
        return void snooze(
          item,
          { snoozedUntil: readingSnoozeDate(choice.until, new Date()) },
          "Snoozed",
        );
      case "wake":
        return void snooze(item, { snoozedUntil: null }, "Back on your list");
      case "subject":
        return void change(item, { subjectId: choice.subjectId }, "Could not file it");
      case "unfinish":
        return void change(item, { done: false }, "Could not change it");
      case "tag":
        return Dialog.prompt({
          title: "Add a tag",
          initialValue: "",
          confirmText: "Add",
          onConfirm: (typed) => {
            const tags = withReadingTag(item.tags, typed);
            if (tags !== null) void change(item, { tags }, "Could not add the tag");
          },
        });
      case "note":
        return Dialog.prompt({
          title: "Your note",
          initialValue: item.notes ?? "",
          confirmText: "Save",
          onConfirm: (notes) =>
            void change(
              item,
              { notes: notes.trim() === "" ? null : notes.trim() },
              "Could not save the note",
            ),
        });
      case "ask":
        return void ask(item);
      case "remove":
        return void removeItem(ref).then((result) => {
          const message = failureMessage(result);
          if (message !== null) Dialog.alert("Could not remove it", message);
          else if (result._tag === "Success") say("Moved to the Trash");
        });
      case "restore":
        return void restoreItem(ref).then((result) => {
          const message = failureMessage(result);
          if (message !== null) Dialog.alert("Could not put it back", message);
        });
      case "delete":
        return Dialog.confirm({
          title: `Delete “${item.title}” for good?`,
          message: "This cannot be undone.",
          confirmText: "Delete",
          destructive: true,
          onConfirm: () =>
            void removeItem(ref).then((result) => {
              const message = failureMessage(result);
              if (message !== null) Dialog.alert("Could not delete it", message);
            }),
        });
    }
  };
  const add = async () => {
    const text = draft.trim();
    if (text === "" || adding) return;
    void Haptics.selectionAsync();
    setAdding(true);
    const result = await addItem({ environmentId, input: { projectId, text } });
    setAdding(false);
    const message = failureMessage(result);
    if (message !== null) {
      Dialog.alert("Could not save it", message);
      return;
    }
    if (result._tag !== "Success") return;
    setDraft("");
    Keyboard.dismiss();
    say(result.value.duplicate ? "Already on your list" : "Saved");
  };

  const data = list.data;
  const subjects = data?.subjects ?? [];
  const actions: RowActions = {
    canChange,
    subjects,
    now,
    onOpen: open,
    onFinish: (item) => void finish(item),
    onMenu: menu,
  };
  const { kept, trashed } = splitTrashedReading(data?.items ?? []);
  const { awake, snoozed } = splitSnoozedReading(kept, now);
  const { next, later } = nextReadingItems(kept, now, subjects);
  const kinds = presentReadingKinds(awake);
  const narrowed = filterReadingItems(searchReadingItems(orderReadingItems(awake), query), filters);
  const active = activeReadingFilters(filters, subjects);
  const timeLeft = readingTimeLeftWords(narrowed);
  const more = readingMoreWords(later);
  const padding = Math.max(insets.bottom, 12);
  const canAdd = draft.trim() !== "" && !adding;

  return (
    <SettingsScreen title={READING_LIST_TITLE}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
        showsVerticalScrollIndicator={false}
        className="flex-1"
        contentContainerClassName="gap-3 px-5 pt-2 pb-6"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setNow(new Date());
              props.reconnect();
              list.refresh();
              setPulled(true);
            }}
          />
        }
      >
        {data === null ? (
          <Text className="pt-2 text-foreground-muted">
            {!props.connected
              ? "Your reading list shows here once your computer is reachable."
              : list.error !== null
                ? "Your reading list couldn't be read. Pull down to try again."
                : "Getting your reading list…"}
          </Text>
        ) : (
          <>
            <SegmentedControl options={VIEWS} selected={view} onSelect={setView} />
            {!props.connected ? (
              <Text textRole="footnote" className="text-foreground-muted">
                Your computer can't be reached right now, so the list can't be changed.
              </Text>
            ) : null}
            {view === "next" ? (
              <>
                {next.length === 0 ? (
                  <Text className="pt-2 text-foreground-muted">
                    {kept.length === 0
                      ? "Nothing saved yet. Paste a link below."
                      : "Nothing left to read for now."}
                  </Text>
                ) : (
                  next.map((item) => (
                    <NextCard
                      key={item.id}
                      item={item}
                      actions={actions}
                      onDoneABit={doneABit}
                      onNotNow={(waiting) =>
                        void snooze(
                          waiting,
                          { snoozedUntil: readingSnoozeDate("tomorrow", new Date()) },
                          "Back tomorrow",
                        )
                      }
                    />
                  ))
                )}
                {more === null ? null : (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setView("everything")}
                    className="min-h-11 justify-center active:opacity-60"
                  >
                    <Text textRole="footnote" className="text-foreground-muted">
                      {more}
                    </Text>
                  </Pressable>
                )}
              </>
            ) : (
              <>
                <View className="flex-row items-center gap-2">
                  <TextInput
                    accessibilityLabel="Search your reading list"
                    placeholder="Search"
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="search"
                    clearButtonMode="while-editing"
                    className="min-h-10 flex-1 rounded-full py-2"
                    value={query}
                    onChangeText={setQuery}
                  />
                  <Menu
                    accessibilityLabel="Filter"
                    actions={readingFilterMenu({
                      filters,
                      subjects,
                      kinds,
                      tags: readingTagCounts(awake).map((entry) => entry.tag),
                    })}
                    onPressAction={({ nativeEvent }) =>
                      setFilters(withReadingFilterChoice(filters, nativeEvent.event, kinds))
                    }
                  >
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Filter"
                      hitSlop={6}
                      className="size-10 items-center justify-center rounded-full bg-subtle active:opacity-70"
                    >
                      <SymbolView
                        name="line.3.horizontal.decrease"
                        size={17}
                        tintColorClassName="accent-icon"
                      />
                    </Pressable>
                  </Menu>
                </View>
                {active.length === 0 ? null : (
                  <View className="flex-row flex-wrap gap-2">
                    {active.map((entry) => (
                      <Chip
                        key={entry.label}
                        label={entry.label}
                        trailingIcon="xmark"
                        selected
                        accessibilityLabel={`Stop showing only ${entry.label}`}
                        onPress={() => setFilters(entry.without)}
                      />
                    ))}
                  </View>
                )}
                {timeLeft === null ? null : (
                  <Text textRole="footnote" className="text-foreground-muted">
                    {timeLeft}
                  </Text>
                )}
                <View>
                  {narrowed.length === 0 ? (
                    <Text className="py-2 text-foreground-muted">
                      {kept.length === 0
                        ? "Nothing saved yet. Paste a link below."
                        : "Nothing here matches."}
                    </Text>
                  ) : (
                    narrowed.map((item) => <ItemRow key={item.id} item={item} actions={actions} />)
                  )}
                </View>
                <FoldedGroup title="Snoozed" items={snoozed} actions={actions} />
                <FoldedGroup title="Trash" items={trashed} actions={actions} />
              </>
            )}
          </>
        )}
      </ScrollView>
      {notice === null ? null : (
        <View className="px-4 pb-2">
          <Toast
            message={notice.words}
            singleLine
            {...(notice.undo === null
              ? {}
              : {
                  action: {
                    label: "Undo",
                    onPress: () => {
                      const item = notice.undo;
                      setNotice(null);
                      if (item !== null) void change(item, { done: false }, "Could not undo it");
                    },
                  },
                })}
            dismissMode="swipe"
            onDismiss={() => setNotice(null)}
          />
        </View>
      )}
      {mayChange ? (
        <KeyboardStickyView offset={{ closed: 0, opened: padding - 8 }}>
          <View
            className="flex-row items-end gap-2 border-t border-border bg-screen px-4 pt-2"
            style={{ paddingBottom: padding }}
          >
            <TextInput
              accessibilityLabel="Paste a link or type a title"
              placeholder="Paste a link or type a title"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              submitBehavior="blurAndSubmit"
              returnKeyType="done"
              editable={props.connected}
              className="max-h-32 flex-1"
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={() => void add()}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Save to your reading list"
              accessibilityState={{ disabled: !canAdd, busy: adding }}
              disabled={!canAdd || !props.connected}
              onPress={() => void add()}
              className={
                canAdd && props.connected
                  ? "size-11 items-center justify-center rounded-full bg-primary active:opacity-70"
                  : "size-11 items-center justify-center rounded-full bg-subtle-strong"
              }
            >
              <SymbolView
                name="plus"
                size={20}
                tintColorClassName={
                  canAdd && props.connected ? "accent-primary-foreground" : "accent-icon-subtle"
                }
              />
            </Pressable>
          </View>
        </KeyboardStickyView>
      ) : null}
    </SettingsScreen>
  );
}
