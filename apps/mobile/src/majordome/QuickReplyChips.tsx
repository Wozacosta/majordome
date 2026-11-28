import { QUICK_REPLY_NOT_SENT, quickReplyChoices } from "@t3tools/shared/majordomeQuickReplies";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { AppText as Text } from "../components/ui/AppText";
import * as Dialog from "../components/ui/Dialog";

/**
 * The answers the assistant offered at the end of its message, one tap each. A tap sends the
 * words as the owner's next message; `onSend` answers false when nothing was sent.
 */
export function QuickReplyChips(props: {
  readonly replies: ReadonlyArray<string>;
  readonly onSend: (reply: string) => Promise<boolean>;
}) {
  const [sent, setSent] = useState(false);
  if (sent) return null;
  const send = (reply: string) => {
    setSent(true);
    void Haptics.selectionAsync();
    props.onSend(reply).then(
      (delivered) => {
        if (!delivered) setSent(false);
      },
      () => {
        setSent(false);
        Dialog.alert(QUICK_REPLY_NOT_SENT);
      },
    );
  };
  return (
    <View className="mt-2.5 flex-row flex-wrap gap-2">
      {quickReplyChoices(props.replies).map((reply) => (
        <Pressable
          key={reply}
          accessibilityRole="button"
          onPress={() => send(reply)}
          className="min-h-10 justify-center rounded-full border border-border bg-card-alt px-4 active:opacity-70"
        >
          <Text className="font-t3-medium text-sm text-foreground">{reply}</Text>
        </Pressable>
      ))}
    </View>
  );
}
