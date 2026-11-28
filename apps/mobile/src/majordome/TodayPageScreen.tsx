import { useAtomValue } from "@effect/atom-react";
import { useNavigation, usePreventRemove } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { KeyboardStickyView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SymbolView } from "../components/ui/AppSymbol";
import { AppText as Text, AppTextInput as TextInput } from "../components/ui/AppText";
import { Button } from "../components/ui/Button";
import { RefreshControl } from "../components/ui/RefreshControl";
import { ScreenScrollView as ScrollView } from "../components/ui/ScreenScrollView";
import { useBarOverlap } from "../components/ui/useBarInset";
import { SettingsScreen } from "../features/settings/components/SettingsScreen";
import { subscribeAppActive } from "../lib/appState";
import { NoteNotice } from "./TodayScreen";
import { TodoRow } from "./TodoRow";
import { localDate, noteLines, waitingFor, type NoteLine } from "./today.logic";
import { useTodaySetup } from "./todaySetup";
import { todayStoreAtom } from "./todayStore";
import { useKeepToday } from "./todaySummary";
import {
  dayFromToday,
  dayTitle,
  indentLine,
  lineEnd,
  markLine,
  shiftDay,
  LINE_MARKS,
} from "./todayView.logic";
import { useDayNote } from "./useDayNote";
import { useVault } from "./useVault";

const INDENT = 22;
const MAX_DEPTH = 4;

function PageLine(props: {
  readonly line: Exclude<NoteLine, { readonly kind: "todo" }>;
  /** A blank line comes before it in the note. */
  readonly spaced: boolean;
  readonly onPress: (index: number) => void;
}) {
  const { line } = props;
  const press = () => props.onPress(line.index);
  if (line.kind === "heading") {
    return (
      <Pressable onPress={press}>
        <Text
          accessibilityRole="header"
          textRole={line.level <= 2 ? "headline" : "body"}
          className="pt-4 pb-1 font-t3-bold text-foreground"
        >
          {line.text}
        </Text>
      </Pressable>
    );
  }
  const indent = { paddingLeft: Math.min(line.depth, MAX_DEPTH) * INDENT };
  return (
    <Pressable
      onPress={press}
      className={props.spaced ? "flex-row gap-2 pt-3.5 pb-1.5" : "flex-row gap-2 py-1.5"}
      style={indent}
    >
      {line.kind === "bullet" ? <Text className="text-foreground-muted">•</Text> : null}
      <Text className="flex-1 text-foreground">{line.text}</Text>
    </Pressable>
  );
}

const MARK_LABELS = { todo: "To-do", bullet: "List", heading: "Title" } as const;

/** The day's note itself: read as it is written, ticked in place, and written in by tapping it. */
export function MajordomeTodayPageScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const barOverlap = useBarOverlap();
  const store = useAtomValue(todayStoreAtom);
  const [today, setToday] = useState(() => localDate(new Date()));
  // Null follows the calendar, so a page left open overnight moves on to the new day.
  const [picked, setPicked] = useState<string | null>(null);
  const day = picked ?? today;
  const [pulled, setPulled] = useState(false);
  const { vault } = useVault(store);
  const { setup, reach, reconnect } = useTodaySetup(store, vault);
  useKeepToday(today);
  const note = useDayNote({ store, vault, day, reach });
  // The note as it is being written; null while it is only read.
  const [draft, setDraft] = useState<string | null>(null);
  // Set for one render to put the caret somewhere; the field owns it the rest of the time.
  const [caret, setCaret] = useState<number | null>(null);
  const at = useRef(0);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- the app coming back to the front is outside React: the day may have changed
  useEffect(() => subscribeAppActive(() => setToday(localDate(new Date()))), []);

  const { content, status } = note;
  const lines = content === null ? [] : noteLines(content);
  const written = content === null ? [] : content.split("\n");
  // A blank line in the note is a breath on the page.
  const spaced = (index: number) => index > 0 && (written[index - 1] ?? "").trim() === "";
  const waiting = waitingFor(store?.captures ?? [], vault, day);
  const away = dayFromToday(day, today);
  const editing = draft !== null;
  const changed = editing && draft !== (content ?? "");
  const refreshing = pulled && reach === "connected" && note.pending;
  if (pulled && !refreshing) setPulled(false);

  const show = (next: string) => {
    const now = localDate(new Date());
    setToday(now);
    setPicked(next === now ? null : next);
    setProblem(null);
    note.clearProblem();
    void Haptics.selectionAsync();
  };
  const tryAgain = () => {
    setToday(localDate(new Date()));
    setProblem(null);
    note.clearProblem();
    reconnect();
    note.refresh();
  };
  /** Opens the note for writing with the caret at the end of line `index`, or of the note. */
  const write = (index?: number) => {
    if (!status.canTick) return;
    const text = content ?? "";
    const position = index === undefined ? text.length : lineEnd(text, index);
    at.current = position;
    setCaret(position);
    setDraft(text);
    setProblem(null);
  };
  /** Saves what was written and goes back to reading; false when it could not be saved. */
  const done = async (): Promise<boolean> => {
    if (draft === null) return true;
    if (!changed) {
      setDraft(null);
      return true;
    }
    setSaving(true);
    const saved = await note.replace(draft);
    setSaving(false);
    if (saved === "saved") {
      setDraft(null);
      setProblem(null);
      return true;
    }
    setProblem(
      saved === "changed"
        ? "The note changed on your computer while you were writing. Press Done again to keep your version."
        : "That couldn't be saved. Check that your computer is on and reachable, then press Done again.",
    );
    return false;
  };
  const apply = (next: { readonly content: string; readonly caret: number }) => {
    at.current = next.caret;
    setDraft(next.content);
    setCaret(next.caret);
  };

  // Leaving saves: a note half written is still the owner's words.
  usePreventRemove(changed || saving, ({ data }) => {
    if (saving) return;
    void done().then((saved) => {
      if (saved) navigation.dispatch(data.action);
    });
  });

  const title = away === null ? "Today's page" : away === "Yesterday" ? away : dayTitle(day, today);

  if (setup !== "ready" || vault === null) {
    return (
      <SettingsScreen title={title}>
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

  const notices = (
    <>
      {status.notice !== null ? (
        <NoteNotice notice={status.notice} computerId={vault.environmentId} onTryAgain={tryAgain} />
      ) : null}
      {(problem ?? note.problem) !== null ? (
        <Text
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          textRole="footnote"
          className="text-danger-foreground"
        >
          {problem ?? note.problem}
        </Text>
      ) : null}
    </>
  );

  if (editing) {
    const padding = Math.max(insets.bottom, 8);
    return (
      <SettingsScreen title={title} guardBack={changed || saving}>
        <View className="flex-1" style={{ paddingTop: barOverlap }}>
          {status.notice !== null || problem !== null ? (
            <View className="gap-2 px-5 pt-2">{notices}</View>
          ) : null}
          <TextInput
            accessibilityLabel={title}
            multiline
            autoFocus
            scrollEnabled
            textAlignVertical="top"
            autoCapitalize="sentences"
            className="min-h-0 flex-1 rounded-none border-0 bg-transparent px-5 pt-3 pb-3"
            value={draft}
            onChangeText={setDraft}
            selection={caret === null ? undefined : { start: caret, end: caret }}
            onSelectionChange={({ nativeEvent }) => {
              at.current = nativeEvent.selection.start;
              if (caret !== null) setCaret(null);
            }}
          />
        </View>
        <KeyboardStickyView offset={{ closed: 0, opened: padding - 8 }}>
          <View
            className="flex-row items-center gap-1 border-t border-border bg-screen px-2 pt-1"
            style={{ paddingBottom: padding }}
          >
            {(Object.keys(LINE_MARKS) as Array<keyof typeof LINE_MARKS>).map((mark) => (
              <Button
                key={mark}
                label={MARK_LABELS[mark]}
                tone="text"
                size="compact"
                onPress={() => apply(markLine(draft, at.current, mark))}
              />
            ))}
            <Button
              label="Indent"
              tone="text"
              size="compact"
              onPress={() => apply(indentLine(draft, at.current))}
            />
            <View className="flex-1" />
            <Button
              label="Done"
              tone="primary"
              size="compact"
              loading={saving}
              disabled={saving}
              onPress={() => void done()}
            />
          </View>
        </KeyboardStickyView>
      </SettingsScreen>
    );
  }

  const empty = lines.length === 0 && waiting.length === 0;
  return (
    <SettingsScreen title={title}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        className="flex-1"
        contentContainerClassName="grow px-5 pt-2 pb-6"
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
        {status.notice !== null || (problem ?? note.problem) !== null ? (
          <View className="gap-2 pb-2">{notices}</View>
        ) : null}
        {lines.map((line) =>
          line.kind === "todo" ? (
            <View
              key={line.index}
              className={spaced(line.index) ? "pt-2" : undefined}
              style={{ paddingLeft: Math.min(line.depth, MAX_DEPTH) * INDENT }}
            >
              <TodoRow
                line={line}
                canTick={status.canTick}
                onTick={(index) => note.tick(index, () => void Haptics.selectionAsync())}
              />
            </View>
          ) : (
            <PageLine key={line.index} line={line} spaced={spaced(line.index)} onPress={write} />
          ),
        )}
        {waiting.map((capture) => (
          <View
            key={capture.id}
            accessible
            accessibilityLabel={`${capture.text}, waiting to send`}
            className="flex-row items-center gap-3 py-1.5"
          >
            <Text className="flex-1 text-foreground-secondary">{capture.text}</Text>
            <SymbolView name="clock" size={14} tintColorClassName="accent-icon-muted" />
          </View>
        ))}
        {/* The rest of the page is the page too: a tap under the last line writes after it. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Write on this page"
          disabled={!status.canTick}
          onPress={() => write()}
          className="min-h-40 flex-1"
        >
          {empty && status.empty !== null ? (
            <Text className="pt-2 text-foreground-muted">
              {status.empty === "getting"
                ? "Getting your page…"
                : status.empty === "later"
                  ? "Your page will show here once your computer is reachable."
                  : "Tap to write."}
            </Text>
          ) : null}
        </Pressable>
      </ScrollView>
      {/* The other days, in words: arrows up in the bar read as a second Back. */}
      <View
        className="flex-row items-center border-t border-border bg-screen px-2 pt-1"
        style={{ paddingBottom: Math.max(insets.bottom, 8) }}
      >
        <Button
          label={away === null ? "Yesterday" : "Earlier"}
          tone="text"
          size="compact"
          icon="chevron.left"
          onPress={() => show(shiftDay(day, -1))}
        />
        {away === null || away === "Yesterday" ? null : (
          <Button label="Later" tone="text" size="compact" onPress={() => show(shiftDay(day, 1))} />
        )}
        <View className="flex-1" />
        {away === null ? null : (
          <Button label="Today" tone="text" size="compact" onPress={() => show(today)} />
        )}
      </View>
    </SettingsScreen>
  );
}
