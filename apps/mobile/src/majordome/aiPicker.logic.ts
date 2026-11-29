import type { ModelLevelTable, ServerProvider } from "@t3tools/contracts";
import { chatLevelChoices, type ModelLevelSettings } from "@t3tools/shared/majordomeModelLevels";

import type { ModelOption, ProviderGroup } from "../lib/modelOptions";
import { assistantAccountName } from "./assistantAi.logic";

/** An AI account "Which AI" can move the chat to, under the name Majordome gives it. */
export interface AiPickerEntry {
  readonly instanceId: string;
  readonly name: string;
  readonly account: ServerProvider;
  readonly models: ReadonlyArray<ModelOption>;
}

const usable = (option: ModelOption) => option.isUnavailable !== true && option.isHidden !== true;

/** The accounts that have a model to answer with, in the order the model list has them. */
export function aiPickerEntries(input: {
  readonly providers: ReadonlyArray<ServerProvider>;
  readonly groups: ReadonlyArray<ProviderGroup>;
}): ReadonlyArray<AiPickerEntry> {
  return input.groups.flatMap((group) => {
    const account = input.providers.find((provider) => provider.instanceId === group.providerKey);
    const models = group.models.filter(usable);
    return account === undefined || models.length === 0
      ? []
      : [{ instanceId: group.providerKey, name: assistantAccountName(account), account, models }];
  });
}

/**
 * The model a chat lands on when it moves to another AI: the level it was on, else Everyday,
 * else the first model the account has.
 */
export function modelOnAi(input: {
  readonly to: AiPickerEntry;
  readonly from: { readonly account: ServerProvider; readonly model: string } | null;
  readonly settings: ModelLevelSettings;
  readonly table: ModelLevelTable | undefined;
}): ModelOption | null {
  const { settings, table } = input;
  const level =
    (input.from === null ? null : chatLevelChoices({ ...input.from, settings, table }).current) ??
    "everyday";
  const choices = chatLevelChoices({
    account: input.to.account,
    settings,
    model: null,
    table,
  }).choices;
  const wanted = [level, "everyday" as const].flatMap((name) =>
    choices.filter((choice) => choice.level === name),
  );
  for (const choice of wanted) {
    const option = input.to.models.find((model) => model.selection.model === choice.model);
    if (option !== undefined) return option;
  }
  return input.to.models[0] ?? null;
}
