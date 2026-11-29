import {
  MODEL_LEVEL_WORDS,
  chatLevelChoices,
  type ModelLevelAccount,
  type ModelLevelSettings,
} from "@t3tools/shared/majordomeModelLevels";
import type { ModelLevelTable, ModelSelection } from "@t3tools/contracts";
import { View } from "react-native";

import { ProviderIcon } from "../components/ProviderIcon";
import { SymbolView } from "../components/ui/AppSymbol";
import { AppText as Text } from "../components/ui/AppText";
import { Menu } from "../components/ui/Menu";
import { ChoiceRow } from "../features/threads/ThreadSettingsRows";
import type { ModelOption } from "../lib/modelOptions";
import type { AiPickerEntry } from "./aiPicker.logic";

/**
 * The top of "Which AI": the three levels of the chat's AI account, in the owner's words. Which
 * model each means is the computer's business. Nothing is drawn when the account has one model
 * to offer.
 */
interface ModelLevelRowsInput {
  readonly account: ModelLevelAccount | null;
  readonly settings: ModelLevelSettings;
  /** The server's table of level defaults; older servers send none. */
  readonly table: ModelLevelTable | undefined;
  readonly options: ReadonlyArray<ModelOption>;
}

/** The levels this chat can move between; fewer than two is nothing to choose from. */
export function modelLevelRows(input: ModelLevelRowsInput) {
  const account = input.account;
  if (account === null) return [];
  const rows = chatLevelChoices({
    account,
    settings: input.settings,
    model: null,
    table: input.table,
  }).choices.flatMap((choice) => {
    const option = input.options.find(
      (candidate) =>
        candidate.selection.instanceId === account.instanceId &&
        candidate.selection.model === choice.model &&
        candidate.isUnavailable !== true &&
        candidate.isHidden !== true,
    );
    return option === undefined ? [] : [{ ...choice, option }];
  });
  return rows.length < 2 ? [] : rows;
}

export function ModelLevelRows(
  props: ModelLevelRowsInput & {
    /** The model the sheet shows as chosen, which may not be applied yet. */
    readonly selected: ModelSelection | null;
    readonly onPress: (option: ModelOption) => void;
  },
) {
  const rows = modelLevelRows(props);
  if (rows.length === 0) return null;
  return (
    <View>
      <Text className="px-5 pb-2 pt-2 text-sm font-t3-medium text-foreground-muted">
        How much AI this chat uses
      </Text>
      <View className="mx-4 overflow-hidden rounded-2xl bg-grouped-card">
        {rows.map((row, index) => (
          <ChoiceRow
            key={row.level}
            label={MODEL_LEVEL_WORDS[row.level].name}
            detail={row.option.label}
            description={MODEL_LEVEL_WORDS[row.level].inChat}
            isLast={index === rows.length - 1}
            selected={
              props.selected?.instanceId === row.option.selection.instanceId &&
              props.selected.model === row.option.selection.model
            }
            onPress={() => props.onPress(row.option)}
          />
        ))}
      </View>
    </View>
  );
}

/**
 * The first choice in "Which AI": the AI that answers, as a menu of the accounts that can. With
 * one account there is nothing to choose and nothing is drawn.
 */
export function AiPickerRow(props: {
  readonly entries: ReadonlyArray<AiPickerEntry>;
  readonly selectedInstanceId: string | undefined;
  readonly onPick: (entry: AiPickerEntry) => void;
}) {
  if (props.entries.length < 2) return null;
  const current = props.entries.find((entry) => entry.instanceId === props.selectedInstanceId);
  return (
    <Menu
      accessible
      accessibilityRole="button"
      accessibilityLabel={current?.name ?? "AI"}
      actions={props.entries.map((entry) => ({
        id: entry.instanceId,
        title: entry.name,
        state: entry.instanceId === props.selectedInstanceId ? "on" : "off",
      }))}
      onPressAction={({ nativeEvent }) => {
        const picked = props.entries.find((entry) => entry.instanceId === nativeEvent.event);
        if (picked !== undefined && picked.instanceId !== props.selectedInstanceId) {
          props.onPick(picked);
        }
      }}
    >
      <View className="mx-4 mb-3 mt-1 min-h-12 flex-row items-center gap-3 rounded-2xl bg-grouped-card px-4">
        {current ? (
          <ProviderIcon
            provider={current.account.driver}
            iconUrl={current.account.iconUrl}
            size={20}
          />
        ) : null}
        <Text className="flex-1 text-base font-t3-medium text-foreground" numberOfLines={1}>
          {current?.name ?? "Choose an AI"}
        </Text>
        <SymbolView name="chevron.down" size={13} tintColorClassName="accent-foreground-muted" />
      </View>
    </Menu>
  );
}
