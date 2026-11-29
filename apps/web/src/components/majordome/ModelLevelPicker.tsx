import type { EnvironmentId, ProviderInstanceId, ServerProvider } from "@t3tools/contracts";
import { isFirstMajordomeAccount, majordomeAiProviderName } from "@t3tools/shared/majordome";
import {
  MODEL_LEVEL_WORDS,
  chatLevelChoices,
  modelOnOtherAccount,
  type ModelLevelAccount,
} from "@t3tools/shared/majordomeModelLevels";
import { canStartChats } from "@t3tools/shared/majordomeNewChat";
import { useAtomValue } from "@effect/atom-react";
import { GaugeIcon } from "lucide-react";

import { useEnvironmentSettings } from "../../hooks/useSettings";
import { environmentServerConfigsAtom } from "../../state/server";
import { ComposerSelectControl, type ComposerControlSize } from "../chat/ComposerControl";
import { useComposerMenuProps } from "../chat/composerEventScope";
import { Select, SelectGroup, SelectGroupLabel, SelectItem, SelectPopup } from "../ui/select";

const OTHER_MODEL = "other";
const AI_PREFIX = "ai:";

/** An account's name in the list: its AI's for the first of its kind, its own for another. */
const accountName = (account: ServerProvider) => {
  const own = account.displayName ?? account.driver;
  return isFirstMajordomeAccount(account) ? majordomeAiProviderName(account, own) : own;
};

/** Majordome's model choice in the message box: a level, with the model it means on this AI account. */
export function ModelLevelPicker(props: {
  readonly environmentId: EnvironmentId;
  readonly account: ModelLevelAccount;
  readonly model: string | null;
  readonly disabled: boolean;
  readonly size: ComposerControlSize;
  /** Whether this chat can move to an account, which a chat already answered by another AI cannot. */
  readonly canMoveTo: (account: ServerProvider) => boolean;
  readonly onSelect: (instanceId: ProviderInstanceId, model: string) => void;
}) {
  const settings = useEnvironmentSettings(props.environmentId);
  const composerFloatingLayerProps = useComposerMenuProps();
  const config = useAtomValue(environmentServerConfigsAtom).get(props.environmentId);
  const table = config?.modelLevelTable;
  const accounts = (config?.providers ?? []).filter(
    (account) => canStartChats(account) && account.models.length > 0 && props.canMoveTo(account),
  );
  const own = accounts.find((account) => account.instanceId === props.account.instanceId);
  const others = accounts.filter((account) => account !== own);
  const { choices, current, currentName } = chatLevelChoices({
    account: props.account,
    settings,
    model: props.model,
    table,
  });
  // One model on this account and the chat is on it: nothing to choose.
  if (others.length === 0 && (choices.length === 0 || (choices.length === 1 && current !== null)))
    return null;
  const level = current === null ? currentName : MODEL_LEVEL_WORDS[current].name;
  // With several AIs to answer, the button says which one this chat is on.
  const label =
    others.length > 0 && own !== undefined
      ? [accountName(own), level].filter(Boolean).join(" · ")
      : level;
  return (
    <Select
      modal={false}
      value={current ?? OTHER_MODEL}
      disabled={props.disabled}
      onValueChange={(value: string | null) => {
        const choice = choices.find((candidate) => candidate.level === value);
        if (choice) return props.onSelect(props.account.instanceId, choice.model);
        const to = others.find((account) => `${AI_PREFIX}${account.instanceId}` === value);
        if (to === undefined) return;
        const model = modelOnOtherAccount({
          to,
          from: props.model === null ? null : { account: props.account, model: props.model },
          settings,
          table,
        });
        if (model !== null) props.onSelect(to.instanceId, model);
      }}
    >
      <ComposerSelectControl
        size={props.size}
        className="min-w-0 shrink"
        aria-label={`Model: ${label ?? "not chosen"}`}
        data-majordome-model-level={current ?? OTHER_MODEL}
      >
        <GaugeIcon className="size-3.5" />
        <span data-composer-control-label>{label}</span>
      </ComposerSelectControl>
      <SelectPopup
        alignItemWithTrigger={false}
        {...composerFloatingLayerProps}
        className="w-[min(20rem,calc(100vw-2rem))]"
      >
        {choices.length > 0 ? (
          <SelectGroup>
            <SelectGroupLabel>How much AI this chat uses</SelectGroupLabel>
            {choices.map((choice) => (
              <SelectItem key={choice.level} value={choice.level}>
                <span className="flex min-w-0 flex-col gap-0.5 py-0.5">
                  <span className="flex items-baseline gap-2">
                    <span className="font-medium">{MODEL_LEVEL_WORDS[choice.level].name}</span>
                    <span className="truncate text-muted-foreground text-xs">
                      {choice.modelName}
                    </span>
                  </span>
                  <span className="whitespace-normal text-muted-foreground text-xs">
                    {MODEL_LEVEL_WORDS[choice.level].inChat}
                  </span>
                </span>
              </SelectItem>
            ))}
          </SelectGroup>
        ) : null}
        {others.length > 0 ? (
          <SelectGroup>
            <SelectGroupLabel>Answer with another AI</SelectGroupLabel>
            {others.map((account) => (
              <SelectItem
                key={account.instanceId}
                value={`${AI_PREFIX}${account.instanceId}`}
                data-majordome-other-ai={account.instanceId}
              >
                {accountName(account)}
              </SelectItem>
            ))}
          </SelectGroup>
        ) : null}
      </SelectPopup>
    </Select>
  );
}
