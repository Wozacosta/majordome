import {
  type AtomCommandResult,
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import type { MajordomeTopic, MajordomeTopicNotesSummary } from "@t3tools/contracts";
import { useNavigate } from "@tanstack/react-router";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ArchiveIcon,
  FolderInputIcon,
  MessageCirclePlusIcon,
  NotebookTextIcon,
  PencilIcon,
  ShapesIcon,
  TrashIcon,
  Undo2Icon,
} from "lucide-react";
import { type ReactNode, useState } from "react";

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
import { Checkbox } from "../ui/checkbox";
import { MenuItem, MenuSeparator } from "../ui/menu";
import { Spinner } from "../ui/spinner";
import { toastManager } from "../ui/toast";
import { notesLink } from "./notes.logic";
import { TopicDialog, type TopicDialogRequest } from "./TopicDialog";
import { TopicIconDialog } from "./TopicIcon";
import type { MajordomeVault } from "./topics.logic";

export function reportTopicFailure(title: string, result: AtomCommandResult<unknown, unknown>) {
  if (result._tag !== "Failure" || isAtomCommandInterrupted(result)) return;
  const error = squashAtomCommandFailure(result);
  toastManager.add({
    type: "error",
    title,
    description: error instanceof Error ? error.message : String(error),
  });
}

export interface TopicActions {
  /** Opens the dialog that starts, renames or moves a topic. */
  readonly openDialog: (request: TopicDialogRequest) => void;
  readonly changeIcon: (topic: MajordomeTopic) => void;
  readonly openFolder: (topic: MajordomeTopic) => void;
  /** Closes the topic, or reopens it; says so, with a way to undo. */
  readonly setFinished: (topic: MajordomeTopic, finished: boolean) => Promise<void>;
  readonly remove: (topic: MajordomeTopic) => void;
  /** The dialogs these open; render it once, beside the menus. */
  readonly dialogs: ReactNode;
}

/** What can be done to a topic, the same from the sidebar's list and from its chat's header. */
export function useTopicActions(
  vault: MajordomeVault,
  options?: {
    readonly onCreated?: (topic: MajordomeTopic) => void | Promise<void>;
    /** Runs before leaving for Notes, for a sidebar that covers the page to close. */
    readonly onLeave?: () => void;
  },
): TopicActions {
  const [dialog, setDialog] = useState<TopicDialogRequest | null>(null);
  const [removing, setRemoving] = useState<MajordomeTopic | null>(null);
  const [choosingIcon, setChoosingIcon] = useState<MajordomeTopic | null>(null);
  const navigate = useNavigate();
  const updateTopic = useAtomCommand(majordomeEnvironment.updateTopic, {
    label: "finish a topic",
    reportFailure: false,
  });

  const setFinished = async (topic: MajordomeTopic, finished: boolean) => {
    const result = await updateTopic({
      environmentId: vault.environmentId,
      input: { projectId: vault.projectId, topicId: topic.id, finished },
    });
    if (result._tag === "Failure") {
      reportTopicFailure(
        finished ? `Could not close ${topic.title}` : `Could not reopen ${topic.title}`,
        result,
      );
      return;
    }
    if (!finished) {
      toastManager.add({ type: "success", title: `${topic.title} is open again` });
      return;
    }
    const toastId = toastManager.add({
      type: "success",
      title: `${topic.title} is closed`,
      description: "Its notes and chat are kept.",
      actionProps: {
        children: "Undo",
        onClick: () => {
          toastManager.close(toastId);
          void setFinished(topic, false);
        },
      },
    });
  };

  return {
    openDialog: setDialog,
    changeIcon: setChoosingIcon,
    openFolder: (topic) => {
      options?.onLeave?.();
      void navigate(
        notesLink({
          projectId: vault.projectId,
          environmentId: vault.environmentId,
          path: topic.keyNote ?? undefined,
        }),
      );
    },
    setFinished,
    remove: setRemoving,
    dialogs: (
      <>
        {dialog !== null ? (
          <TopicDialog
            vault={vault}
            request={dialog}
            onClose={() => setDialog(null)}
            onCreated={dialog.kind === "create" ? options?.onCreated : undefined}
          />
        ) : null}
        {removing !== null ? (
          <RemoveTopicDialog vault={vault} topic={removing} onClose={() => setRemoving(null)} />
        ) : null}
        {choosingIcon !== null ? (
          <TopicIconDialog
            vault={vault}
            topic={choosingIcon}
            onClose={() => setChoosingIcon(null)}
          />
        ) : null}
      </>
    ),
  };
}

/**
 * A topic's menu, the same wherever it shows: on its row in the sidebar and in its chat's header.
 * A closed topic offers no new chat and has no place to move to.
 */
export function TopicMenuItems({
  topic,
  actions,
  onNewChat,
  onMove,
}: {
  readonly topic: MajordomeTopic;
  readonly actions: TopicActions;
  readonly onNewChat: () => void;
  /** The ways to move it in the sidebar's list; null where it cannot move. */
  readonly onMove?: {
    readonly up: boolean;
    readonly down: boolean;
    readonly by: (offset: number) => void;
  } | null;
}) {
  const done = topic.finishedAt !== undefined;
  return (
    <>
      {done ? null : (
        <>
          <MenuItem onClick={onNewChat}>
            <MessageCirclePlusIcon />
            New chat about this
          </MenuItem>
          <MenuSeparator />
        </>
      )}
      <MenuItem onClick={() => actions.openDialog({ kind: "rename", topic })}>
        <PencilIcon />
        Rename
      </MenuItem>
      <MenuItem onClick={() => actions.openDialog({ kind: "folder", topic })}>
        <FolderInputIcon />
        Change folder
      </MenuItem>
      <MenuItem onClick={() => actions.changeIcon(topic)}>
        <ShapesIcon />
        Change icon
      </MenuItem>
      <MenuItem onClick={() => actions.openFolder(topic)}>
        <NotebookTextIcon />
        Open folder in Notes
      </MenuItem>
      {done || onMove == null ? null : (
        <>
          <MenuSeparator />
          <MenuItem disabled={!onMove.up} onClick={() => onMove.by(-1)}>
            <ArrowUpIcon />
            Move up
          </MenuItem>
          <MenuItem disabled={!onMove.down} onClick={() => onMove.by(1)}>
            <ArrowDownIcon />
            Move down
          </MenuItem>
        </>
      )}
      <MenuSeparator />
      <MenuItem onClick={() => void actions.setFinished(topic, !done)}>
        {done ? <Undo2Icon /> : <ArchiveIcon />}
        {done ? "Reopen this topic" : "Close this topic"}
      </MenuItem>
      <MenuItem variant="destructive" onClick={() => actions.remove(topic)}>
        <TrashIcon />
        Remove topic
      </MenuItem>
    </>
  );
}

/** "12 notes", "1 note"; null when the server did not count them. */
function notesCountLabel(count: number | undefined): string | null {
  if (count === undefined) return null;
  return count === 1 ? "1 note" : `${count} notes`;
}

function RemoveTopicDialog({
  vault,
  topic,
  onClose,
}: {
  readonly vault: MajordomeVault;
  readonly topic: MajordomeTopic;
  readonly onClose: () => void;
}) {
  const quiet = { reportFailure: false } as const;
  const removeTopic = useAtomCommand(majordomeEnvironment.removeTopic, {
    label: "remove a topic",
    ...quiet,
  });
  const deleteWithNotes = useAtomCommand(majordomeEnvironment.deleteTopicWithNotes, {
    label: "delete a topic and its notes",
    ...quiet,
  });
  const summarize = useAtomCommand(majordomeEnvironment.summarizeTopicNotes, {
    label: "say what a topic's notes hold",
    ...quiet,
  });
  const undo = useAtomCommand(majordomeEnvironment.undoVaultRun, {
    label: "undo a topic's deletion",
    ...quiet,
  });
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [deleteNotes, setDeleteNotes] = useState(false);
  const [loss, setLoss] = useState<MajordomeTopicNotesSummary | "reading" | null>(null);
  const target = {
    environmentId: vault.environmentId,
    input: { projectId: vault.projectId, topicId: topic.id },
  };

  const chooseDeleteNotes = (checked: boolean) => {
    setDeleteNotes(checked);
    if (!checked || loss !== null) return;
    setLoss("reading");
    void summarize(target).then((result) =>
      setLoss(result._tag === "Success" ? result.value : { summary: null, otherFiles: 0 }),
    );
  };

  const bringBack = async (commit: string) => {
    const result = await undo({
      environmentId: vault.environmentId,
      input: { projectId: vault.projectId, commit },
    });
    if (result._tag === "Failure") {
      reportTopicFailure(`Could not bring ${topic.title} back`, result);
    } else if (result.value.status === "undone") {
      toastManager.add({ type: "success", title: `${topic.title} and its notes are back` });
    } else {
      toastManager.add({
        type: "error",
        title: `Could not bring ${topic.title} back`,
        description: "Try “Undo this” under What it did.",
      });
    }
  };

  const confirm = async () => {
    setBusy(true);
    if (!deleteNotes) {
      const result = await removeTopic(target);
      setBusy(false);
      if (result._tag === "Failure") reportTopicFailure(`Could not remove ${topic.title}`, result);
      onClose();
      return;
    }
    const result = await deleteWithNotes(target);
    setBusy(false);
    onClose();
    if (result._tag === "Failure") {
      reportTopicFailure(`Could not delete ${topic.title}`, result);
      return;
    }
    const commit = result.value.undoCommit;
    const toastId = toastManager.add({
      type: "success",
      title: `${topic.title} and its notes are deleted`,
      ...(commit === null
        ? {}
        : {
            actionProps: {
              children: "Undo",
              onClick: () => {
                toastManager.close(toastId);
                void bringBack(commit);
              },
            },
          }),
    });
  };

  const count = notesCountLabel(topic.notesCount);
  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <AlertDialogPopup>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove {topic.title} from your topics?</AlertDialogTitle>
          <AlertDialogDescription>
            {deleteNotes
              ? `The folder ${topic.folder} is deleted with everything in it. Its chats move to Chats, outside any topic.`
              : `Its notes stay in ${topic.folder}. Its chats move to Chats, outside any topic, and a routine that posts in this topic keeps posting in the same chat.`}
          </AlertDialogDescription>
          {topic.folderExists ? (
            <label className="mt-2 flex items-center gap-2.5 text-left text-sm">
              <Checkbox
                checked={deleteNotes}
                disabled={busy}
                onCheckedChange={(checked) => chooseDeleteNotes(checked === true)}
              />
              <span>
                Delete its notes too
                {count === null ? null : <span className="text-muted-foreground"> ({count})</span>}
              </span>
            </label>
          ) : null}
          {deleteNotes && loss !== null ? (
            <div
              className="mt-1 rounded-lg border border-destructive/24 bg-destructive/4 p-3 text-left text-sm"
              data-topic-notes-loss={loss === "reading" ? "reading" : "read"}
            >
              {loss === "reading" ? (
                <p className="flex items-center gap-2 text-muted-foreground">
                  <Spinner className="size-3.5" />
                  Reading the notes to tell you what you would lose
                </p>
              ) : (
                <>
                  {loss.summary === null ? null : (
                    <>
                      <p className="font-medium">You would lose</p>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4.5 text-foreground/80">
                        {loss.summary.split("\n").map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    </>
                  )}
                  {loss.otherFiles === 0 ? null : (
                    <p className={loss.summary === null ? undefined : "mt-2"}>
                      {loss.otherFiles === 1
                        ? "1 file kept with the notes goes too."
                        : `${loss.otherFiles} files kept with the notes go too.`}
                    </p>
                  )}
                </>
              )}
              <button
                type="button"
                className="mt-2 font-medium underline underline-offset-2"
                onClick={() => {
                  onClose();
                  void navigate({ to: "/settings/backup" });
                }}
              >
                Back up first
              </button>
            </div>
          ) : null}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose disabled={busy} render={<Button variant="outline" disabled={busy} />}>
            Cancel
          </AlertDialogClose>
          <Button
            variant="destructive"
            disabled={busy || (deleteNotes && loss === "reading")}
            onClick={() => void confirm()}
          >
            {deleteNotes ? "Remove and delete notes" : "Remove topic"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogPopup>
    </AlertDialog>
  );
}
