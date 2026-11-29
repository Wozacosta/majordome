import { ClaudeSignInError, type ServerProvider } from "@t3tools/contracts";
import * as Schema from "effect/Schema";

const isClaudeSignInError = Schema.is(ClaudeSignInError);

/** What a provider still needs before it can answer, as the setup screens tell it. */
export function getOnboardingProviderState(provider: ServerProvider | undefined) {
  if (provider === undefined) return "checking";
  if (!provider.enabled || provider.status === "disabled") return "disabled";
  if (!provider.installed && provider.status === "warning" && provider.auth.status === "unknown")
    return "checking";
  if (!provider.installed) return "install";
  if (provider.auth.status === "unauthenticated") return "signIn";
  if (provider.status === "ready" && awaitsFirstAgentCheck(provider)) return "checking";
  if (provider.status === "ready") return "ready";
  return "attention";
}

/**
 * An ACP Registry agent reports itself ready as soon as it is installed, before its first session
 * shows whether it is signed in; until then it lists only a stand-in "default" model.
 */
function awaitsFirstAgentCheck(provider: ServerProvider): boolean {
  if (provider.driver !== "acpRegistry" || provider.auth.status !== "unknown") return false;
  const builtIn = provider.models.filter((model) => !model.isCustom);
  return builtIn.length === 0 || (builtIn.length === 1 && builtIn[0]?.slug === "default");
}

export interface ClaudeSignInFailure {
  readonly message: string;
  /** Whether the same link and attempt still take a code, so the owner need not start over. */
  readonly attemptOpen: boolean;
}

export function claudeSignInFailure(error: unknown, machine: string): ClaudeSignInFailure {
  if (isClaudeSignInError(error)) {
    return { message: error.message, attemptOpen: error.reason === "codeIncomplete" };
  }
  return {
    message: `Majordome couldn't reach ${machine} to sign in. Check the connection, then start over.`,
    attemptOpen: false,
  };
}
