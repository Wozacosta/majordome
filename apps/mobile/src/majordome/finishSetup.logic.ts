import type { getOnboardingProviderState } from "@t3tools/shared/claudeSignIn";

export interface ClaudeSetupRow {
  /** `signIn` is the one state the phone can settle by itself. */
  readonly kind: "checking" | "ready" | "signIn" | "elsewhere";
  readonly text: string;
}

/** Claude's line on the phone's setup: where it stands and whether the phone can sign it in. */
export function claudeSetupRow(
  state: ReturnType<typeof getOnboardingProviderState>,
  allowed: boolean,
  machine: string,
): ClaudeSetupRow {
  switch (state) {
    case "checking":
      return { kind: "checking", text: "Checking…" };
    case "ready":
      return { kind: "ready", text: "Signed in" };
    case "signIn":
      return allowed
        ? { kind: "signIn", text: "Not signed in yet" }
        : { kind: "elsewhere", text: `This phone isn't allowed to sign in. Do it on ${machine}.` };
    case "install":
      return { kind: "elsewhere", text: `Not installed yet. Install it on ${machine}.` };
    case "disabled":
      return { kind: "elsewhere", text: `Turned off in Settings on ${machine}.` };
    case "attention":
      return { kind: "elsewhere", text: `Needs a look on ${machine}.` };
  }
}

export type FinishStepStatus = "now" | "done" | "later";

export interface FinishSteps {
  /** `value` is what was answered: the AIs that are signed in, or that it was put off. */
  readonly ai: { readonly status: FinishStepStatus; readonly value: string | null };
  readonly notes: { readonly status: FinishStepStatus };
  /** Both steps are answered, so the setup can be left. */
  readonly canLeave: boolean;
}

export const AI_LATER = "Later";

/**
 * The setup's two steps, one open at a time: the AI first, then the notes. The AI step closes
 * once one is signed in or the owner puts it off, and stays open while a sign-in is under way.
 */
export function finishSteps(input: {
  readonly readyAis: ReadonlyArray<string>;
  readonly aiLater: boolean;
  readonly signingIn: boolean;
  readonly hasNotes: boolean;
}): FinishSteps {
  const ready = input.readyAis.length > 0;
  const aiOpen = input.signingIn || (!ready && !input.aiLater);
  return {
    ai: {
      status: aiOpen ? "now" : ready ? "done" : "later",
      value: aiOpen ? null : ready ? input.readyAis.join(", ") : AI_LATER,
    },
    notes: { status: input.hasNotes ? "done" : aiOpen ? "later" : "now" },
    canLeave: input.hasNotes && !aiOpen,
  };
}
