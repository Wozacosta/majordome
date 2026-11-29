/** Which AI account and model a new chat starts on when nobody picks one. */

import type { ModelLevelTable, ModelSelection, ServerProvider } from "@t3tools/contracts";

import { getOnboardingProviderState } from "./claudeSignIn.ts";
import {
  isProviderReady,
  levelOfModel,
  modelLevelsForProvider,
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

/**
 * Where a chat goes once its AI account is signed out: the same level on the AI new chats use.
 * Null while the account is anything but signed out (a server still checking it must not move
 * chats), or when no account can answer.
 */
export function chatSelectionAfterSignOut(input: {
  readonly selection: ModelSelection;
  readonly providers: ReadonlyArray<ServerProvider>;
  readonly settings: ModelLevelSettings;
  readonly table?: ModelLevelTable | undefined;
}): ModelSelection | null {
  const account = input.providers.find(
    (provider) => provider.instanceId === input.selection.instanceId,
  );
  if (account === undefined || getOnboardingProviderState(account) !== "signIn") return null;
  const levels = newChatModelLevels(input);
  const level =
    levelOfModel(
      modelLevelsForProvider(account, input.settings, input.table),
      input.selection.model,
    ) ?? "everyday";
  const target = levels[level] ?? levels.everyday;
  const answers = input.providers.some(
    (provider) => provider.instanceId === target?.instanceId && canStartChats(provider),
  );
  return answers ? target : null;
}
