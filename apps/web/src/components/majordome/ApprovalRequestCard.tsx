import { useAtomValue } from "@effect/atom-react";
import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import type {
  EnvironmentId,
  OrchestrationV2ProjectedTurnItem,
  OrchestrationV2TurnItem,
  ThreadId,
  TurnItemId,
} from "@t3tools/contracts";
import {
  ownerRequestAnswers,
  ownerRequestFailureMessage,
  ownerRequestView,
} from "@t3tools/shared/majordomeOwnerRequests";
import { AsyncResult } from "effect/reactivity";
import { CheckIcon, MinusIcon, ShieldQuestionIcon } from "lucide-react";

import { majordomeEnvironment } from "../../state/majordome";
import { useAtomCommand } from "../../state/use-atom-command";
import { WorkLogRow } from "../chat/WorkLog";
import { AskingButlerCat } from "./ButlerCat";
import { OwnerAnswerButtons } from "./OwnerAnswerButtons";
import { Muted } from "./paper";

type RequestItem = Extract<OrchestrationV2TurnItem, { readonly type: "secret_request" }>;

const ANSWERS = ownerRequestAnswers("approval");

/** The assistant asks before it changes a setting: the owner allows it or says no. */
export function ApprovalRequestCard({
  environmentId,
  item,
  visibility,
}: {
  readonly environmentId: EnvironmentId;
  readonly item: RequestItem;
  readonly visibility: OrchestrationV2ProjectedTurnItem["visibility"];
}) {
  const view = ownerRequestView("approval", item, visibility);
  if (view.state === "settled") {
    const Icon =
      view.outcome === "waiting"
        ? ShieldQuestionIcon
        : view.outcome === "allowed"
          ? CheckIcon
          : MinusIcon;
    return (
      <WorkLogRow
        data-v2-item-type={item.type}
        icon={<Icon className="size-3.5 text-icon-muted" aria-hidden />}
        label={view.line}
      />
    );
  }
  return (
    <div
      data-v2-item-type={item.type}
      data-approval-request
      className="flex min-w-0 flex-col gap-3 rounded-xl border border-border/60 bg-card p-4"
    >
      <div className="flex min-w-0 items-start gap-3">
        <AskingButlerCat requestKey={item.id} className="size-11" />
        <div className="flex min-w-0 flex-col gap-1 pt-0.5">
          <p className="min-w-0 text-sm font-medium wrap-anywhere text-foreground">{view.title}</p>
          {view.reason !== null ? (
            <p className="text-sm wrap-anywhere text-muted-foreground">{view.reason}</p>
          ) : null}
        </div>
      </div>
      <ApprovalActions
        environmentId={environmentId}
        threadId={item.threadId}
        turnItemId={item.id}
      />
      <Muted className="text-xs">{view.note}</Muted>
    </div>
  );
}

/** "Allow" and "Don't allow", wherever the owner answers: the conversation or the feed. */
function ApprovalActions({
  environmentId,
  threadId,
  turnItemId,
}: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  readonly turnItemId: TurnItemId;
}) {
  const answer = useAtomCommand(majordomeEnvironment.answerApproval, {
    label: "answer approval",
    reportFailure: false,
    reportDefect: false,
  });
  const canAnswer = useAtomValue(majordomeEnvironment.answerApproval.permissionAtom(environmentId));
  if (!canAnswer) return <Muted>{ANSWERS.cannotAnswer}</Muted>;
  return (
    <OwnerAnswerButtons
      allowLabel={ANSWERS.allow}
      answer={async (allow) => {
        const result = await answer({ environmentId, input: { threadId, turnItemId, allow } });
        return result._tag === "Failure" && !isAtomCommandInterrupted(result)
          ? ownerRequestFailureMessage("approval", squashAtomCommandFailure(result))
          : null;
      }}
    />
  );
}

/**
 * In the feed's "Needs you": when the card a run waits on asks to change a setting, what it asks
 * and the two answers. Nothing for any other card, or on a server from before this.
 */
export function ApprovalFeedRequest({
  environmentId,
  threadId,
  turnItemId,
}: {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  readonly turnItemId: TurnItemId;
}) {
  const request = AsyncResult.getOrElse(
    useAtomValue(majordomeEnvironment.approval({ environmentId, input: { threadId, turnItemId } })),
    () => null,
  );
  if (request === null) return null;
  return (
    <div className="flex min-w-0 flex-col gap-2" data-approval-request>
      <p className="min-w-0 wrap-anywhere">
        Wants to: {request.title}.{request.detail ? ` ${request.detail}` : ""}
      </p>
      <ApprovalActions environmentId={environmentId} threadId={threadId} turnItemId={turnItemId} />
    </div>
  );
}
