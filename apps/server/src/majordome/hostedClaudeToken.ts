import type { ServerSettings } from "@t3tools/contracts";

import { CLAUDE_SIGN_IN_TOKEN_VARIABLE } from "../provider/claudeSignInOutput.ts";

/**
 * `next` with no Claude sign-in token the server did not already keep: a server Majordome hosts
 * may not collect them. A saved one can still be removed, and one kept from before stays.
 */
export function withoutNewClaudeSignInTokens(
  current: ServerSettings,
  next: ServerSettings,
): ServerSettings {
  const isToken = (variable: { readonly name: string }) =>
    // Windows reads names without regard to case.
    variable.name.toUpperCase() === CLAUDE_SIGN_IN_TOKEN_VARIABLE;
  const providerInstances = Object.fromEntries(
    Object.entries(next.providerInstances).map(([id, instance]) => {
      if (instance.driver !== "claudeAgent" || instance.environment?.some(isToken) !== true) {
        return [id, instance];
      }
      const saved =
        current.providerInstances[id as keyof typeof current.providerInstances]?.environment?.find(
          isToken,
        );
      const environment = instance.environment.flatMap((variable) =>
        !isToken(variable) ? [variable] : saved ? [saved] : [],
      );
      const { environment: _omit, ...rest } = instance;
      return [id, environment.length > 0 ? { ...rest, environment } : rest];
    }),
  );
  return { ...next, providerInstances };
}
