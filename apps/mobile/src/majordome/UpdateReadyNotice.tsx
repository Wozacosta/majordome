import { useState, useSyncExternalStore } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Toast } from "../components/ui/Toast";
import { appUpdateReady, runAppUpdateCheck } from "../features/updates/app-updates";

/** The words of the notice shown once a newer version of the app has been downloaded. */
export const UPDATE_READY_WORDS = { message: "An update is ready", action: "Restart" } as const;

// Home and a chat both end with a message box about this tall; the notice sits above it.
const ABOVE_MESSAGE_BOX = 84;

/**
 * Says a newer version of the app is downloaded and restarts into it on a tap. Left alone, the
 * app still restarts into it the next time it is closed.
 */
export function UpdateReadyNotice() {
  const insets = useSafeAreaInsets();
  const ready = useSyncExternalStore(appUpdateReady.subscribe, appUpdateReady.get);
  const [dismissed, setDismissed] = useState(false);
  if (!ready || dismissed) return null;
  return (
    <View
      collapsable={false}
      className="absolute left-4 right-4 z-[100]"
      style={{ bottom: insets.bottom + ABOVE_MESSAGE_BOX }}
      pointerEvents="box-none"
    >
      <Toast
        message={UPDATE_READY_WORDS.message}
        action={{
          label: UPDATE_READY_WORDS.action,
          onPress: () => void runAppUpdateCheck({ applyMode: "immediate" }),
        }}
        dismissMode="swipe"
        onDismiss={() => setDismissed(true)}
      />
    </View>
  );
}
