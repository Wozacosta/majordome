import { useAtomValue } from "@effect/atom-react";
import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import { useState } from "react";

import { majordomeEnvironment } from "../../state/majordome";
import { useAtomCommand } from "../../state/use-atom-command";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "../ui/alert-dialog";
import { Button } from "../ui/button";
import { SettingsRow } from "../settings/settingsLayout";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "../ui/select";
import { Spinner } from "../ui/spinner";
import { toastManager } from "../ui/toast";
import { bringTargets, serverOwnNotes, type NotesFolderRef } from "./bringNotes.logic";
import { StatusLine } from "./paper";
import { useMachineNames } from "./useMachineNames";
import { useMajordomeVaults } from "./useMajordomeVaults";

/**
 * "Bring into…": moves one notes folder's topics, with their notes and chats, into another on
 * the same computer, after a yes. Shown only where there is another folder and the right to.
 */
function BringNotesButton({
  from,
  targets,
  size = "xs",
}: {
  readonly from: NotesFolderRef;
  readonly targets: ReadonlyArray<NotesFolderRef>;
  readonly size?: "xs" | "sm";
}) {
  const allowed = useAtomValue(majordomeEnvironment.bringNotes.permissionAtom(from.environmentId));
  const bring = useAtomCommand(majordomeEnvironment.bringNotes, { reportFailure: false });
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const into = targets.find((target) => target.projectId === chosen) ?? targets[0];
  if (!allowed || into === undefined) return null;

  const confirm = async () => {
    setBusy(true);
    setError(null);
    const result = await bring({
      environmentId: from.environmentId,
      input: { projectId: into.projectId, fromProjectId: from.projectId },
    });
    setBusy(false);
    if (result._tag === "Failure") {
      if (!isAtomCommandInterrupted(result)) {
        const cause = squashAtomCommandFailure(result);
        setError(cause instanceof Error ? cause.message : String(cause));
      }
      return;
    }
    setOpen(false);
    const count = result.value.topics.length;
    toastManager.add({
      type: "success",
      title:
        count === 0
          ? `“${from.title}” had no topics. It is archived.`
          : `${count === 1 ? "1 topic is" : `${count} topics are`} now in “${into.title}”.`,
    });
  };

  return (
    <>
      <Button size={size} variant="outline" onClick={() => setOpen(true)}>
        Bring into…
      </Button>
      <AlertDialog
        open={open}
        onOpenChange={(next) => {
          if (!busy) setOpen(next);
        }}
      >
        <AlertDialogPopup>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Bring “{from.title}” into “{into.title}”?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Its topics come over with their notes and chats. Nothing in “{into.title}” is written
              over. “{from.title}” is then archived: hidden, with everything in it kept.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {targets.length > 1 ? (
            <div className="px-6 pb-2">
              <Select
                value={into.projectId}
                onValueChange={(value) => {
                  if (typeof value === "string") setChosen(value);
                }}
              >
                <SelectTrigger size="sm" aria-label="Notes folder to bring them into">
                  <SelectValue>{into.title}</SelectValue>
                </SelectTrigger>
                <SelectPopup>
                  {targets.map((target) => (
                    <SelectItem key={target.projectId} value={target.projectId}>
                      {target.title}
                    </SelectItem>
                  ))}
                </SelectPopup>
              </Select>
            </div>
          ) : null}
          {error === null ? null : (
            <div className="px-6 pb-2">
              <StatusLine tone="error">{error}</StatusLine>
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline" disabled={busy} />}>
              Cancel
            </AlertDialogClose>
            <Button disabled={busy} onClick={() => void confirm()}>
              {busy ? <Spinner size="sm" /> : null}
              Bring over
            </Button>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>
    </>
  );
}

/** Under a server that has this computer's notes: the notes it started with, and the way to join them. */
export function ServerOwnNotes({
  environmentId,
}: {
  readonly environmentId: NotesFolderRef["environmentId"];
}) {
  const { copies } = useMajordomeVaults();
  const { localEnvironmentId } = useMachineNames();
  const found = serverOwnNotes(copies, environmentId, localEnvironmentId);
  if (found === null) return null;
  return found.own.map((own) => (
    <StatusLine key={own.projectId} tone="neutral">
      <span className="inline-flex flex-wrap items-center gap-2">
        Also holds notes of its own, “{own.title}”.
        <BringNotesButton from={own} targets={[found.into]} />
      </span>
    </StatusLine>
  ));
}

/** The Notes folders page's row for one folder: offered while the computer has another. */
export function BringNotesRow({
  members,
}: {
  readonly members: ReadonlyArray<{
    readonly environmentId: NotesFolderRef["environmentId"];
    readonly id: NotesFolderRef["projectId"];
  }>;
}) {
  const { copies } = useMajordomeVaults();
  const from = copies.find((copy) =>
    members.some(
      (member) =>
        member.environmentId === copy.environmentId &&
        member.id === copy.projectId &&
        bringTargets(copies, copy).length > 0,
    ),
  );
  if (from === undefined) return null;
  return (
    <SettingsRow
      title="Bring these notes into another folder"
      description="Its topics move there with their notes and chats. This folder is then archived."
      control={<BringNotesButton from={from} targets={bringTargets(copies, from)} size="sm" />}
    />
  );
}
