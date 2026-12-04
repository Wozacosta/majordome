import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import type { EnvironmentId } from "@t3tools/contracts";
import { useGT } from "gt-react-native";

import * as Dialog from "../components/ui/Dialog";
import { tryOpenExternalUrl } from "../lib/openExternalUrl";
import { usePreparedConnection } from "../state/session";
import { useAtomCommand } from "../state/use-atom-command";
import { majordomeEnvironment } from "./state";

/** The address the phone reaches a computer at, which an app's sign-in comes back to. */
export function connectionOrigin(httpBaseUrl: string | null): string | null {
  if (httpBaseUrl === null) return null;
  try {
    return new URL(httpBaseUrl).origin;
  } catch {
    return null;
  }
}

/**
 * Connects an app on the computer a conversation is on, from the assistant's link: the phone
 * asks first, then opens the app's own sign-in page in the browser, where the owner is likely
 * signed in already. The computer hears of the approval by itself.
 */
export function useConnectApp(environmentId: EnvironmentId) {
  const gt = useGT();
  const start = useAtomCommand(majordomeEnvironment.startConnection, { reportFailure: false });
  const prepared = usePreparedConnection(environmentId);
  const origin = connectionOrigin(prepared._tag === "Some" ? prepared.value.httpBaseUrl : null);

  const connect = async (app: { readonly id: string; readonly name: string }) => {
    const failed = (message: string) =>
      Dialog.alert(gt("{app} wasn't connected", { app: app.name }), message);
    if (origin === null) {
      failed(gt("Majordome isn't connected to that computer right now."));
      return;
    }
    const result = await start({ environmentId, input: { appId: app.id, origin } });
    if (result._tag === "Failure") {
      if (!isAtomCommandInterrupted(result)) failed(String(squashAtomCommandFailure(result)));
      return;
    }
    await tryOpenExternalUrl(result.value.authorizationUrl, "mcp-app");
  };

  return (app: { readonly id: string; readonly name: string }) =>
    Dialog.alert(gt("Connect {app}?", { app: app.name }), undefined, [
      { text: gt("Cancel"), style: "cancel" },
      { text: gt("Connect"), onPress: () => void connect(app) },
    ]);
}
