import * as Cause from "effect/Cause";
import { useRef, useState } from "react";

import { useEnvironmentQuery } from "../state/query";
import { useAtomCommand } from "../state/use-atom-command";
import { majordomeEnvironment } from "./state";
import { toggleTodo, type TodayStore } from "./today.logic";
import { noteStatus, type ComputerReach } from "./todayView.logic";

export type NoteSaved = "saved" | "changed" | "failed";

/**
 * A day's note as the phone shows it: the computer's, or the phone's copy of today's when it
 * cannot be reached, with the owner's own changes shown at once while they are saved.
 */
export function useDayNote(input: {
  readonly store: TodayStore | null;
  readonly vault: TodayStore["vault"];
  readonly day: string;
  readonly reach: ComputerReach;
}) {
  const { store, vault, day, reach } = input;
  const note = useEnvironmentQuery(
    vault === null
      ? null
      : majordomeEnvironment.dailyNote({
          environmentId: vault.environmentId,
          input: { projectId: vault.projectId, date: day },
        }),
  );
  const saveDailyNote = useAtomCommand(majordomeEnvironment.saveDailyNote, {
    reportFailure: false,
  });
  // The note as the owner's changes leave it, shown over the last read (`over`) until a fresh one lands.
  const [edit, setEdit] = useState<{
    readonly date: string;
    readonly shown: string;
    readonly over: string | null;
    readonly saving: boolean;
  } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const saves = useRef<Promise<boolean>>(Promise.resolve(true));

  const kept = store?.note?.date === day ? store.note : null;
  const read = note.isSuccess ? (note.data?.content ?? null) : (kept?.content ?? null);
  if (edit !== null && !edit.saving && (edit.date !== day || read !== edit.over)) setEdit(null);
  const content = edit !== null && edit.date === day ? edit.shown : read;
  const status = noteStatus({
    reach,
    read: note.isSuccess
      ? "answered"
      : note.isPending || note.failure === null
        ? "waiting"
        : "failed",
    hasNote: kept !== null,
  });

  /** Writes the note as `next` over what is on screen; "changed" when the computer's moved on. */
  const replace = async (next: string): Promise<NoteSaved> => {
    if (vault === null || !status.canTick) return "failed";
    setEdit({ date: day, shown: next, over: read, saving: true });
    const result = await saveDailyNote({
      environmentId: vault.environmentId,
      input: { projectId: vault.projectId, date: day, content: next, base: content },
    });
    if (result._tag === "Success") {
      setEdit((current) => (current?.shown === next ? { ...current, saving: false } : current));
      return "saved";
    }
    const error = Cause.squash(result.cause);
    setEdit((current) => (current?.date === day ? null : current));
    note.refresh();
    return typeof error === "object" && error !== null && "reason" in error
      ? error.reason === "changed"
        ? "changed"
        : "failed"
      : "failed";
  };

  const tick = (index: number, onTicked?: () => void) => {
    if (vault === null || content === null || !status.canTick) return;
    const next = toggleTodo(content, index);
    if (next === content) return;
    onTicked?.();
    setProblem(null);
    setEdit({ date: day, shown: next, over: read, saving: true });
    const saved = { projectId: vault.projectId, date: day, content: next, base: content };
    // Each save starts from what the one before it wrote, so ticks made in a row go out in order.
    const before = edit === null || edit.date !== day ? Promise.resolve(true) : saves.current;
    saves.current = before.then(async (carryOn) => {
      if (!carryOn) return false;
      const result = await saveDailyNote({ environmentId: vault.environmentId, input: saved });
      if (result._tag === "Success") {
        setEdit((current) => (current?.shown === next ? { ...current, saving: false } : current));
        return true;
      }
      const error = Cause.squash(result.cause);
      const changed =
        typeof error === "object" && error !== null && "reason" in error
          ? error.reason === "changed"
          : false;
      setEdit((current) => (current?.date === saved.date ? null : current));
      setProblem(
        changed
          ? "That tick wasn't saved: the note changed on your computer in the meantime. This is the latest version, so you can tick it again."
          : "That tick couldn't be saved. Check that your computer is on and reachable, then try again.",
      );
      note.refresh();
      return false;
    });
  };

  return {
    content,
    status,
    problem,
    clearProblem: () => setProblem(null),
    tick,
    replace,
    refresh: note.refresh,
    pending: note.isPending,
    answered: note.successResult,
  };
}
