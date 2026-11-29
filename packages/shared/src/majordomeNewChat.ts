/** Which AI account and model a new chat starts on when nobody picks one. */

import type { ModelLevelTable, ModelSelection, ServerProvider } from "@t3tools/contracts";

import { getOnboardingProviderState } from "./claudeSignIn.ts";
import {
  isProviderReady,
  resolveModelLevels,
  type ModelLevel,
  type ModelLevelSettings,
} from "./majordomeModelLevels.ts";

/**
 * Whether a new chat on this account would get an answer. Running is not enough: Mistral keeps
 * running after a sign-out with its sign-in unknown, which the setup screens show as unchecked.
 */
export function canStartChats(provider: ServerProvider): boolean {
  return isProviderReady(provider) && getOnboardingProviderState(provider) === "ready";
}

/**
 * The model each level means for new chats: the owner's choice while its account can answer, else
 * that level on the first account that can. A choice on a signed-out account stays saved, so new
 * chats go back to it once it is signed in again.
 */
export function newChatModelLevels(input: {
  readonly providers: ReadonlyArray<ServerProvider>;
  readonly settings: ModelLevelSettings;
  readonly table?: ModelLevelTable | undefined;
}): Record<ModelLevel, ModelSelection | null> {
  return resolveModelLevels({ ...input, providers: input.providers.filter(canStartChats) });
}
