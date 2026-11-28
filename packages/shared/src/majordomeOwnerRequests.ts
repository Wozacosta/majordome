import {
  MAJORDOME_APPROVAL_FAILURE_MESSAGES,
  MAJORDOME_PRIVATE_DOCUMENT_FAILURE_MESSAGES,
  type OrchestrationV2TurnItem,
} from "@t3tools/contracts";

type SecretRequestItem = Extract<OrchestrationV2TurnItem, { readonly type: "secret_request" }>;

/**
 * The two cards only the owner answers with a yes or a no: before a setting changes, and before
 * one private document is opened. Both arrive as a `secret_request` item, told apart by delivery.
 */
export type OwnerRequestKind = "approval" | "private_document";

/** The card an assistant shows before it changes something that is hard to take back. */
export function isApprovalRequest(
  item: OrchestrationV2TurnItem,
): item is SecretRequestItem & { readonly delivery: "approval" } {
  return item.type === "secret_request" && item.delivery === "approval";
}

/** The card an assistant's request for a private document shows in its conversation. */
export function isPrivateDocumentRequest(
  item: OrchestrationV2TurnItem,
): item is SecretRequestItem & { readonly delivery: "private_document" } {
  return item.type === "secret_request" && item.delivery === "private_document";
}

export function ownerRequestKind(item: OrchestrationV2TurnItem): OwnerRequestKind | null {
  if (isApprovalRequest(item)) return "approval";
  return isPrivateDocumentRequest(item) ? "private_document" : null;
}

type Outcome = Exclude<SecretRequestItem["secretStatus"], "pending">;

const COPY: Readonly<
  Record<
    OwnerRequestKind,
    {
      readonly title: (label: string) => string;
      readonly allow: string;
      readonly note: string;
      readonly cannotAnswer: string;
      readonly outcomes: Readonly<Record<Outcome, string>>;
      readonly failures: Readonly<Record<string, string>>;
    }
  >
> = {
  approval: {
    title: (label) => `Majordome wants to: ${label}`,
    allow: "Allow",
    note: "Nothing changes unless you allow it.",
    cannotAnswer: "This connection can't change settings, so it can't answer.",
    outcomes: {
      saved: "You allowed it",
      declined: "You said no",
      cancelled: "Closed without an answer",
    },
    failures: MAJORDOME_APPROVAL_FAILURE_MESSAGES,
  },
  private_document: {
    title: (label) => `Open “${label}”?`,
    allow: "Allow once",
    note: "Allowing opens this one private document for this chat. Its readable copy is deleted when the run ends or after 15 minutes.",
    cannotAnswer: "This connection can't answer for private documents.",
    outcomes: {
      saved: "Allowed once",
      declined: "Not allowed",
      cancelled: "Closed without an answer",
    },
    failures: MAJORDOME_PRIVATE_DOCUMENT_FAILURE_MESSAGES,
  },
};

export const OWNER_REQUEST_DENY = "Don't allow";

/** The two answers, and what is said in their place on a connection that may not give one. */
export function ownerRequestAnswers(kind: OwnerRequestKind): {
  readonly allow: string;
  readonly deny: string;
  readonly cannotAnswer: string;
} {
  const { allow, cannotAnswer } = COPY[kind];
  return { allow, deny: OWNER_REQUEST_DENY, cannotAnswer };
}
const WAITING_ELSEWHERE = "Waiting for an answer where it was asked";
const FAILED = "Something went wrong. Try again.";

export type OwnerRequestView =
  | {
      /** Waiting here: the question, above its two answers. */
      readonly state: "ask";
      readonly title: string;
      /** Why the assistant asks, in its words. */
      readonly reason: string | null;
      /** What allowing means, under the answers. */
      readonly note: string;
    }
  | {
      /** One line: answered, closed, or waiting in the conversation it was asked in. */
      readonly state: "settled";
      readonly outcome: "waiting" | "allowed" | "closed";
      readonly line: string;
    };

/**
 * What a card shows. `visibility` is the projected row's: a card copied into another
 * conversation (a fork) can only be answered where it was asked.
 */
export function ownerRequestView(
  kind: OwnerRequestKind,
  item: Pick<SecretRequestItem, "label" | "reason" | "secretStatus">,
  visibility: "local" | "inherited" | "synthetic",
): OwnerRequestView {
  const copy = COPY[kind];
  if (item.secretStatus !== "pending") {
    return {
      state: "settled",
      outcome: item.secretStatus === "saved" ? "allowed" : "closed",
      line: `${item.label} · ${copy.outcomes[item.secretStatus]}`,
    };
  }
  if (visibility !== "local") {
    return { state: "settled", outcome: "waiting", line: `${item.label} · ${WAITING_ELSEWHERE}` };
  }
  return {
    state: "ask",
    title: copy.title(item.label),
    reason: item.reason.trim() === "" ? null : item.reason,
    note: copy.note,
  };
}

/** A failed answer, as the server words it: the request closed meanwhile, or its run stopped. */
export function ownerRequestFailureMessage(kind: OwnerRequestKind, error: unknown): string {
  if (typeof error === "object" && error !== null && "reason" in error) {
    const { reason } = error;
    const { failures } = COPY[kind];
    if (typeof reason === "string" && Object.hasOwn(failures, reason)) return failures[reason]!;
  }
  return FAILED;
}
