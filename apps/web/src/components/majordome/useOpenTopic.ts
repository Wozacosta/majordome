import { scopeProjectRef, scopeThreadRef } from "@t3tools/client-runtime/environment";
import {
  type AtomCommandResult,
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import {
  type EnvironmentId,
  MajordomeTopicsError,
  type ProjectId,
  type ThreadId,
} from "@t3tools/contracts";
import { useNavigate } from "@tanstack/react-router";
import * as Schema from "effect/Schema";

import { readThreadShell } from "../../state/entities";
import { majordomeEnvironment } from "../../state/majordome";
import { useAtomCommand } from "../../state/use-atom-command";
import { buildThreadRouteParams } from "../../threadRoutes";
import { useSidebar } from "../ui/sidebar";
import { toastManager } from "../ui/toast";
import { isEmptyChat } from "./chats.logic";
import { conversationHomeRef } from "./conversationHome";
import { notePendingSideChat } from "./pendingSideChats";
import type { MajordomeVault, VaultTopic } from "./topics.logic";

const isTopicsError = Schema.is(MajordomeTopicsError);

/** Whether opening failed because that computer's notes have no such topic. */
function isTopicMissing(result: AtomCommandResult<unknown, unknown>): boolean {
  if (result._tag !== "Failure" || isAtomCommandInterrupted(result)) return false;
  const error = squashAtomCommandFailure(result);
  return isTopicsError(error) && error.reason === "topic-missing";
}

/**
 * Opens a topic's conversation, starting it the first time, or with `sideChat` starts another chat
 * about the topic. A conversation is started on the notes folder's home, whichever copy `vault`
 * is. Resolves false, after saying why, when the conversation could not be started.
 */
export function useOpenTopic(vault: Pick<MajordomeVault, "environmentId" | "projectId">) {
  const navigate = useNavigate();
  const { isMobile, setOpenMobile } = useSidebar();
  const openTopic = useAtomCommand(majordomeEnvironment.openTopic, {
    label: "open a topic",
    reportFailure: false,
  });
  const syncNotes = useAtomCommand(majordomeEnvironment.backUpNow, {
    label: "send a new topic to your server",
    reportFailure: false,
  });

  const goToThread = (environmentId: EnvironmentId, threadId: ThreadId) => {
    if (isMobile) setOpenMobile(false);
    void navigate({
      to: "/$environmentId/$threadId",
      params: buildThreadRouteParams(scopeThreadRef(environmentId, threadId)),
    });
  };

  return async (
    topic: VaultTopic,
    options?: {
      readonly sideChat?: boolean;
      /** The topic was made on `vault` a moment ago, so another computer has not heard of it. */
      readonly justCreated?: boolean;
    },
  ): Promise<boolean> => {
    const sideChat = options?.sideChat === true;
    if (topic.threadId !== null && !sideChat) {
      goToThread(topic.threadEnvironmentId, topic.threadId);
      return true;
    }
    if (sideChat) {
      // One chat nobody wrote in is enough: a second "New chat" opens it rather than adding another.
      const empty = (topic.sideChats ?? []).find((chat) => {
        const shell = readThreadShell(scopeThreadRef(chat.environmentId, chat.threadId));
        return shell != null && shell.settledOverride !== "settled" && isEmptyChat(shell);
      });
      if (empty !== undefined) {
        goToThread(empty.environmentId, empty.threadId);
        return true;
      }
    }
    const home = conversationHomeRef(scopeProjectRef(vault.environmentId, vault.projectId));
    if (home === null) return false;
    if (options?.justCreated === true && home.environmentId !== vault.environmentId) {
      // The topic list travels with the notes; opening says what went wrong if this did not work.
      await syncNotes({
        environmentId: vault.environmentId,
        input: { projectId: vault.projectId, peerOnly: true },
      });
    }
    const openOn = (copy: {
      readonly environmentId: EnvironmentId;
      readonly projectId: ProjectId;
    }) =>
      openTopic({
        environmentId: copy.environmentId,
        input: { projectId: copy.projectId, topicId: topic.id, ...(sideChat ? { sideChat } : {}) },
      });
    let place: { readonly environmentId: EnvironmentId; readonly projectId: ProjectId } = home;
    let result = await openOn(home);
    if (home.environmentId !== vault.environmentId && isTopicMissing(result)) {
      // The other computer has not heard of the topic, as when the notes are no longer kept in
      // step: its conversation starts on the copy that has it.
      place = vault;
      result = await openOn(vault);
    }
    if (result._tag === "Failure") {
      if (!isAtomCommandInterrupted(result)) {
        const error = squashAtomCommandFailure(result);
        toastManager.add({
          type: "error",
          title: `Could not open ${topic.title}`,
          description: error instanceof Error ? error.message : String(error),
        });
      }
      return false;
    }
    if (sideChat) {
      notePendingSideChat({ ...place, topicId: topic.id, threadId: result.value.threadId });
    }
    goToThread(place.environmentId, result.value.threadId);
    return true;
  };
}
