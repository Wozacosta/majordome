import { Pressable } from "react-native";

import { SymbolView } from "../components/ui/AppSymbol";
import { AppText as Text } from "../components/ui/AppText";
import type { TodoLine } from "./todayView.logic";

export function TodoRow(props: {
  readonly line: TodoLine;
  readonly canTick: boolean;
  readonly onTick: (index: number) => void;
}) {
  const { line } = props;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={line.text}
      accessibilityState={{ checked: line.done, disabled: !props.canTick }}
      accessibilityHint={
        props.canTick ? undefined : "Can be ticked once your computer is reachable"
      }
      disabled={!props.canTick}
      className={
        props.canTick
          ? "min-h-11 flex-row items-center gap-3 active:opacity-60"
          : "min-h-11 flex-row items-center gap-3 opacity-60"
      }
      onPress={() => props.onTick(line.index)}
    >
      <SymbolView
        name={line.done ? "checkmark.circle.fill" : "circle"}
        size={24}
        tintColorClassName={line.done ? "accent-icon-muted" : "accent-icon"}
      />
      <Text
        className={
          line.done
            ? "flex-1 py-2 text-foreground-muted line-through"
            : "flex-1 py-2 text-foreground"
        }
      >
        {line.text}
      </Text>
    </Pressable>
  );
}
