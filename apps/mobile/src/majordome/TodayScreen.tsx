import { useAtomValue } from "@effect/atom-react";
import type { EnvironmentId, ScheduledTask } from "@t3tools/contracts";
import { useNavigation } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { useEffect, useState, type ReactNode } from "react";
import { Platform, Pressable, View } from "react-native";
import { KeyboardStickyView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SymbolView } from "../components/ui/AppSymbol";
import { AppText as Text, AppTextInput as TextInput } from "../components/ui/AppText";
import { Button } from "../components/ui/Button";
import * as Dialog from "../components/ui/Dialog";
import { ListSection } from "../components/ui/ListSection";
import { Menu } from "../components/ui/Menu";
import { RefreshControl } from "../components/ui/RefreshControl";
import { RowPressable } from "../components/ui/RowPressable";
import { ScreenScrollView as ScrollView } from "../components/ui/ScreenScrollView";
import { useSelectWorkspaceDetail } from "../features/layout/workspace/useSelectWorkspaceDetail";
import { SettingsScreen } from "../features/settings/components/SettingsScreen";
import { useScheduledTaskEditor } from "../features/settings/scheduled-task-editor";
import { editDraft } from "../features/settings/scheduledTaskDraft";
import { subscribeAppActive } from "../lib/appState";
import { useEnvironmentQuery } from "../state/query";
import { serverEnvironment } from "../state/server";
import { useAtomCommand } from "../state/use-atom-command";
import { useWorkspaceEnvironments } from "../state/workspace";
import { useHomeJournal } from "./homeAsk";
import {
  reminderRows,
  remindersForToday,
  routineRows,
  routinesForDay,
  routineStatus,
  withRoutineHidden,
  type ReminderLine,
  type RoutineRow,
} from "./routine.logic";
import { subscribeAgain, useEndedComputers } from "./serverEnded";
import { SERVER_ENDED } from "./serverEnded.logic";
import { TodoRow } from "./TodoRow";
import { localDate, noteLines, noteSections, waitingFor, type TodayStore } from "./today.logic";
import { useTodaySetup } from "./todaySetup";
import { todayStoreAtom, updateTodayStore } from "./todayStore";
import { useKeepToday } from "./todaySummary";
import {
  daySheet,
  pageSize,
  reminderStart,
  todoProgress,
  type ComputerReach,
} from "./todayView.logic";
import { useDayNote } from "./useDayNote";
import { useVault } from "./useVault";

const NONE: ReadonlyArray<never> = [];

export const NOTE_NOTICES = {
  connecting: "Connecting to your computer…",
  unreachable: "Your computer can't be reached.",
  failed: "This day's note couldn't be read.",
} as const;

/** Why the note on screen may be old, with the way to try again. */
export function NoteNotice(props: {
  readonly notice: keyof typeof NOTE_NOTICES;
  /** The computer the note is on. */
  readonly computerId: string;
  readonly onTryAgain: () => void;
}) {
  const navigation = useNavigation();
  const endedComputers = useEndedComputers();
  const ended =
    props.notice === "unreachable" &&
    endedComputers?.ids.some((id) => id === props.computerId) === true;
  return (
    <View className="flex-row items-center gap-2" accessibilityRole="text">
      <SymbolView
        name={props.notice === "failed" ? "exclamationmark.triangle" : "wifi.slash"}
        size={16}
        tintColorClassName="accent-icon-muted"
      />
      <Text textRole="footnote" className="flex-1 text-foreground-secondary">
        {ended ? SERVER_ENDED.note : NOTE_NOTICES[props.notice]}
      </Text>
      {ended ? (
        <Button
          label={SERVER_ENDED.subscribe}
          tone="text"
          size="compact"
          onPress={() => subscribeAgain(navigation)}
        />
      ) : props.notice === "connecting" ? null : (
        <Button label="Try again" tone="text" size="compact" onPress={props.onTryAgain} />
      )}
    </View>
  );
}

function AddButton(props: { readonly label: string; readonly onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      hitSlop={10}
      onPress={props.onPress}
      className="size-7 items-center justify-center rounded-full active:opacity-60"
    >
      <SymbolView name="plus" size={16} tintColorClassName="accent-icon-muted" />
    </Pressable>
  );
}

function AddRow(props: { readonly label: string; readonly onPress: () => void }) {
  return (
    <RowPressable accessibilityRole="button" onPress={props.onPress}>
      <View className="min-h-11 flex-row items-center gap-3 px-4 py-2">
        <SymbolView name="plus" size={16} tintColorClassName="accent-icon" />
        <Text className="text-foreground">{props.label}</Text>
      </View>
    </RowPressable>
  );
}

/** What the computer's own list of tasks lets the phone do with one row: open, edit, run now. */
function useTaskActions(input: {
  readonly environmentId: EnvironmentId;
  readonly tasks: ReadonlyArray<ScheduledTask> | null;
}) {
  const navigation = useNavigation();
  const selectDetail = useSelectWorkspaceDetail();
  const { startEditor, draftForEnvironment } = useScheduledTaskEditor();
  const environmentLabel =
    useWorkspaceEnvironments().find(
      (environment) => environment.environmentId === input.environmentId,
    )?.environmentLabel ?? "";
  const runNow = useAtomCommand(serverEnvironment.runScheduledTaskNow, { reportFailure: false });
  const taskOf = (id: string) => input.tasks?.find((task) => String(task.id) === id) ?? null;
  const edit = (id: string) => {
    const task = taskOf(id);
    if (task === null) return;
    startEditor({ environmentId: input.environmentId, environmentLabel, draft: editDraft(task) });
    navigation.navigate("SettingsScheduledTaskEdit");
  };
  return {
    has: (id: string) => taskOf(id) !== null,
    edit,
    open: (row: { readonly id: string; readonly threadId: string | null }) => {
      if (row.threadId === null) return edit(row.id);
      selectDetail({
        name: "Thread",
        params: { environmentId: String(input.environmentId), threadId: row.threadId },
      });
    },
    run: (row: { readonly id: string; readonly title: string }) => {
      const task = taskOf(row.id);
      if (task === null) return;
      void Haptics.selectionAsync();
      void runNow({ environmentId: input.environmentId, input: { id: task.id } }).then((result) => {
        if (result._tag === "Success") return;
        Dialog.alert(
          `Couldn't run ${row.title}`,
          "Check that your computer is on and reachable, then try again.",
        );
      });
    },
    /** Opens the form for a new one: a routine, or a reminder for one time (`once`, an ISO time). */
    add: (once?: string) => {
      const draft = draftForEnvironment(input.environmentId);
      startEditor({
        environmentId: input.environmentId,
        environmentLabel,
        draft:
          once === undefined
            ? draft
            : { ...draft, schedule: { ...draft.schedule, mode: "once", runAt: once } },
      });
      navigation.navigate("SettingsScheduledTaskNew");
    },
  };
}

type TaskActions = ReturnType<typeof useTaskActions>;

/** The reminders still to come and the ones that came back today, each with its time in front. */
function TodayReminders(props: {
  readonly lines: ReadonlyArray<ReminderLine>;
  readonly actions: TaskActions;
  readonly connected: boolean;
}) {
  const { lines, actions } = props;
  if (lines.length === 0 && !props.connected) return null;
  const add = () => actions.add(reminderStart(new Date()));
  // The next one to come is the one worth a glance.
  const next = lines.find((line) => line.pending)?.reminder.id;
  return (
    <ListSection
      title="Reminders"
      trailing={
        props.connected && lines.length > 0 ? (
          <AddButton label="Add a reminder" onPress={add} />
        ) : undefined
      }
    >
      {lines.map((line) => {
        const { reminder } = line;
        const usable = props.connected && actions.has(reminder.id);
        return (
          <Menu
            key={reminder.id}
            shouldOpenOnLongPress
            actions={[
              { id: "run", title: "Run now", attributes: { disabled: !usable } },
              { id: "edit", title: "Edit", attributes: { disabled: !usable } },
            ]}
            onPressAction={({ nativeEvent }) =>
              nativeEvent.event === "run" ? actions.run(reminder) : actions.edit(reminder.id)
            }
          >
            <RowPressable
              accessibilityRole="button"
              accessibilityLabel={[line.lead, line.trail, reminder.title]
                .filter((part) => part !== null)
                .join(", ")}
              disabled={reminder.threadId === null && !usable}
              onPress={() => actions.open(reminder)}
            >
              <View className="min-h-11 flex-row items-center gap-3 px-4 py-2">
                <Text
                  className={
                    reminder.id === next
                      ? "w-12 font-t3-bold text-primary-text"
                      : line.pending
                        ? "w-12 font-t3-bold text-foreground"
                        : "w-12 text-foreground-muted"
                  }
                  style={{ fontVariant: ["tabular-nums"] }}
                >
                  {line.lead}
                </Text>
                <Text
                  numberOfLines={1}
                  className={
                    line.pending ? "flex-1 text-foreground" : "flex-1 text-foreground-muted"
                  }
                >
                  {reminder.title}
                </Text>
                {line.trail === null ? null : (
                  <Text
                    textRole="footnote"
                    className={
                      line.tone === "warning" ? "text-warning-foreground" : "text-foreground-muted"
                    }
                  >
                    {line.trail}
                  </Text>
                )}
                {reminder.threadId === null ? null : (
                  <SymbolView
                    name="chevron.right"
                    size={12}
                    tintColorClassName="accent-icon-muted"
                  />
                )}
              </View>
            </RowPressable>
          </Menu>
        );
      })}
      {lines.length === 0 ? <AddRow label="Add a reminder" onPress={add} /> : null}
    </ListSection>
  );
}

function RoutineLine(props: {
  readonly routine: RoutineRow;
  readonly status: string | null;
  readonly warning: boolean;
  readonly hidden: boolean;
  readonly usable: boolean;
  readonly actions: TaskActions;
}) {
  const { routine, actions } = props;
  return (
    <Menu
      shouldOpenOnLongPress
      actions={[
        { id: "run", title: "Run now", attributes: { disabled: !props.usable } },
        { id: "edit", title: "Edit", attributes: { disabled: !props.usable } },
        props.hidden
          ? { id: "show", title: "Show in Chats" }
          : { id: "hide", title: "Hide from Chats" },
      ]}
      onPressAction={({ nativeEvent }) => {
        const action = nativeEvent.event;
        if (action === "run") return actions.run(routine);
        if (action === "edit") return actions.edit(routine.id);
        updateTodayStore((current) => ({
          ...current,
          hiddenRoutines: withRoutineHidden(
            current.hiddenRoutines ?? [],
            routine.title,
            action === "hide",
          ),
        }));
      }}
    >
      <RowPressable
        accessibilityRole="button"
        accessibilityLabel={
          props.status === null ? routine.title : `${routine.title}, ${props.status}`
        }
        disabled={routine.threadId === null && !props.usable}
        onPress={() => actions.open(routine)}
      >
        <View className="min-h-11 flex-row items-center gap-3 px-4 py-2">
          <Text
            numberOfLines={1}
            className={props.hidden ? "flex-1 text-foreground-muted" : "flex-1 text-foreground"}
          >
            {routine.title}
          </Text>
          {props.status === null ? null : (
            <Text
              textRole="footnote"
              className={props.warning ? "text-warning-foreground" : "text-foreground-muted"}
            >
              {props.status}
            </Text>
          )}
          {routine.threadId === null ? null : (
            <SymbolView name="chevron.right" size={12} tintColorClassName="accent-icon-muted" />
          )}
        </View>
      </RowPressable>
    </Menu>
  );
}

/** The routines: how each one went today or when it runs next, with the way to its chat. */
function TodayRoutines(props: {
  readonly routines: ReadonlyArray<RoutineRow>;
  readonly hiddenTitles: ReadonlyArray<string>;
  readonly today: string;
  readonly actions: TaskActions;
  readonly connected: boolean;
}) {
  const { actions, today } = props;
  const [unfolded, setUnfolded] = useState(false);
  const { shown, hidden } = routinesForDay(props.routines, today, today, props.hiddenTitles);
  const listed = shown.length + hidden.length;
  if (listed === 0 && !props.connected) return null;
  const line = (routine: RoutineRow, isHidden: boolean) => {
    const status = routineStatus(routine, today, today);
    return (
      <RoutineLine
        key={routine.id}
        routine={routine}
        status={status?.text ?? null}
        warning={status?.tone === "warning"}
        hidden={isHidden}
        usable={props.connected && actions.has(routine.id)}
        actions={actions}
      />
    );
  };
  return (
    <ListSection
      title="Routines"
      trailing={
        props.connected && listed > 0 ? (
          <AddButton label="Add a routine" onPress={() => actions.add()} />
        ) : undefined
      }
    >
      {shown.map((routine) => line(routine, false))}
      {hidden.length === 0 ? null : (
        <RowPressable
          accessibilityRole="button"
          accessibilityLabel={`${hidden.length} hidden`}
          accessibilityState={{ expanded: unfolded }}
          onPress={() => setUnfolded((value) => !value)}
        >
          <View className="min-h-11 flex-row items-center px-4 py-2">
            <Text textRole="footnote" className="text-foreground-muted">
              {`${hidden.length} hidden`}
            </Text>
          </View>
        </RowPressable>
      )}
      {unfolded ? hidden.map((routine) => line(routine, true)) : null}
      {listed === 0 ? <AddRow label="Add a routine" onPress={() => actions.add()} /> : null}
    </ListSection>
  );
}

/** The foot of the page, over the keyboard when it is up: the way into the day's page, and the box that writes to it. */
function WriteBar(props: { readonly children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const padding = Math.max(insets.bottom, 12);
  return (
    <KeyboardStickyView offset={{ closed: 0, opened: padding - 8 }}>
      {/* Solid, as home's box is: the page's own surface lets the rows under it show through. */}
      <View
        className="gap-1 border-t border-border bg-screen px-4 pt-1"
        style={{ paddingBottom: padding }}
      >
        {props.children}
      </View>
    </KeyboardStickyView>
  );
}

export function MajordomeTodayScreen() {
  const store = useAtomValue(todayStoreAtom);
  const { vault } = useVault(store);
  const { setup, reach, reconnect } = useTodaySetup(store, vault);
  // Home says what is missing before there is a notes folder; this page only has a day to show after.
  if (setup !== "ready" || vault === null) {
    return (
      <SettingsScreen title="Today">
        {setup === "starting" ? null : (
          <Text className="px-5 pt-4 text-foreground-muted">
            {setup === "looking"
              ? "Looking for your notes…"
              : "Your day shows here once your notes are set up."}
          </Text>
        )}
      </SettingsScreen>
    );
  }
  return <Today store={store} vault={vault} reach={reach} reconnect={reconnect} />;
}

function Today(props: {
  readonly store: TodayStore | null;
  readonly vault: NonNullable<TodayStore["vault"]>;
  readonly reach: ComputerReach;
  readonly reconnect: () => void;
}) {
  const { store, vault, reach, reconnect } = props;
  const navigation = useNavigation();
  const [today, setToday] = useState(() => localDate(new Date()));
  const [draft, setDraft] = useState("");
  const [pulled, setPulled] = useState(false);
  useKeepToday(today);
  const note = useDayNote({ store, vault, day: today, reach });
  const tasks = useEnvironmentQuery(
    serverEnvironment.scheduledTasksLive({ environmentId: vault.environmentId, input: {} }),
  );
  const connected = reach === "connected";
  const keep = useHomeJournal(vault, connected);
  const listed = tasks.data?.tasks ?? null;
  const actions = useTaskActions({ environmentId: vault.environmentId, tasks: listed });

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- the app coming back to the front is outside React: the day may have changed
  useEffect(() => subscribeAppActive(() => setToday(localDate(new Date()))), []);

  const { content, status } = note;
  const todos = content === null ? null : daySheet(noteSections(content, today)).todos;
  const open = todos?.filter((todo) => !todo.done) ?? NONE;
  const progress = content === null ? null : todoProgress(noteSections(content, today));
  const waiting = waitingFor(store?.captures ?? [], vault, today);
  const size = pageSize((content === null ? 0 : noteLines(content).length) + waiting.length);
  const routines = listed ? routineRows(listed) : (store?.routines ?? NONE);
  const reminders = remindersForToday(
    listed ? reminderRows(listed) : (store?.reminders ?? NONE),
    today,
  );
  const canAdd = draft.trim().length > 0;
  // The pull's own turn only: later reads happen quietly, and none is waited for without a connection.
  const refreshing = pulled && connected && note.pending;
  if (pulled && !refreshing) setPulled(false);

  const tryAgain = () => {
    setToday(localDate(new Date()));
    note.clearProblem();
    reconnect();
    note.refresh();
  };
  const add = () => {
    if (!canAdd) return;
    void Haptics.selectionAsync();
    keep(draft);
    setDraft("");
  };

  return (
    <SettingsScreen title="Today">
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
        showsVerticalScrollIndicator={false}
        className="flex-1"
        contentContainerClassName="gap-5 px-5 pt-2 pb-6"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              tryAgain();
              setPulled(true);
            }}
          />
        }
      >
        {status.notice !== null ? (
          <NoteNotice
            notice={status.notice}
            computerId={vault.environmentId}
            onTryAgain={tryAgain}
          />
        ) : null}
        {note.problem !== null ? (
          <Text
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            textRole="footnote"
            className="text-danger-foreground"
          >
            {note.problem}
          </Text>
        ) : null}
        <TodayReminders lines={reminders} actions={actions} connected={connected} />
        {open.length > 0 ? (
          <ListSection
            title="To do"
            trailing={
              progress === null ? undefined : (
                <Text textRole="footnote" className="px-2 text-foreground-muted">
                  {`${progress.done} of ${progress.total}`}
                </Text>
              )
            }
          >
            <View className="px-4 py-2">
              {open.map((line) => (
                <TodoRow
                  key={line.index}
                  line={line}
                  canTick={status.canTick}
                  onTick={(index) => note.tick(index, () => void Haptics.selectionAsync())}
                />
              ))}
            </View>
          </ListSection>
        ) : null}
        <TodayRoutines
          routines={routines}
          hiddenTitles={store?.hiddenRoutines ?? NONE}
          today={today}
          actions={actions}
          connected={connected}
        />
      </ScrollView>
      <WriteBar>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={size === null ? "Today's page" : `Today's page, ${size}`}
          onPress={() => navigation.navigate("TodayPage")}
          className="min-h-11 flex-row items-center gap-2 px-1 active:opacity-60"
        >
          <SymbolView name="doc.text" size={17} tintColorClassName="accent-primary-text" />
          <Text className="font-t3-medium text-foreground">Today's page</Text>
          <Text numberOfLines={1} className="min-w-0 flex-1 text-foreground-muted">
            {size === null ? "" : `· ${size}`}
          </Text>
          <SymbolView name="chevron.right" size={12} tintColorClassName="accent-chevron" />
        </Pressable>
        <View className="flex-row items-end gap-2">
          <TextInput
            accessibilityLabel="Write a line"
            placeholder="Write a line…"
            multiline
            // Return adds the line and puts the keyboard away; a line break has no place in one line.
            submitBehavior="blurAndSubmit"
            returnKeyType="done"
            className="max-h-32 flex-1"
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={add}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add to today's page"
            accessibilityState={{ disabled: !canAdd }}
            disabled={!canAdd}
            onPress={add}
            className={
              canAdd
                ? "size-11 items-center justify-center rounded-full bg-primary active:opacity-70"
                : "size-11 items-center justify-center rounded-full bg-subtle-strong"
            }
          >
            <SymbolView
              name="arrow.up"
              size={20}
              tintColorClassName={canAdd ? "accent-primary-foreground" : "accent-icon-subtle"}
            />
          </Pressable>
        </View>
      </WriteBar>
    </SettingsScreen>
  );
}
