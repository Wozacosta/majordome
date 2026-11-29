import {
  AuthProvidersManageScope,
  type EnvironmentId,
  type ServerProvider,
  type ServerSettings,
} from "@t3tools/contracts";
import { CopyIcon, ExternalLinkIcon } from "lucide-react";
import { useState } from "react";

import { isWebUrl } from "../../browser/webUrl";
import { namedClipboardTarget, writeTextToClipboard } from "../../hooks/useCopyToClipboard";
import { ensureLocalApi } from "../../localApi";
import { mistralSetupStep } from "../../onboarding/welcomePage.logic";
import { useEnvironmentQuery } from "../../state/query";
import { serverEnvironment } from "../../state/server";
import { useEnvironmentScope } from "../../state/session";
import { useAtomCommand } from "../../state/use-atom-command";
import { Button } from "../ui/button";
import { Spinner } from "../ui/spinner";
import { useSetupCommand } from "./GeminiSetup";

const COMMANDS = { reportFailure: false, reportDefect: false };

/**
 * Mistral's setup on the welcome page and in Settings: the computer downloads Vibe, Mistral's own
 * program, then the owner signs in on Mistral's page, from this device or any other.
 */
export function MistralSetup({
  environmentId,
  name,
  provider,
  settings,
  onClose,
}: {
  readonly environmentId: EnvironmentId;
  /** What the row above calls this AI. */
  readonly name: string;
  readonly provider: ServerProvider;
  readonly settings: Pick<ServerSettings, "providerInstances" | "projectSettingsOverrides">;
  /** Where the card can be closed, as on the welcome page; Settings keeps it until it is done. */
  readonly onClose?: (() => void) | undefined;
}) {
  const { instanceId } = provider;
  const canManage = useEnvironmentScope(environmentId, AuthProvidersManageScope);
  const refresh = useAtomCommand(serverEnvironment.refreshProviders, COMMANDS);
  const { pending, error, run } = useSetupCommand();
  const step = mistralSetupStep({ provider, settings });

  return (
    <div
      ref={(node) => node?.scrollIntoView({ block: "nearest" })}
      className="my-2 rounded-lg border border-border/70 bg-background px-3 py-2 text-xs text-foreground"
    >
      {step === "signIn" ? (
        <MistralSignIn
          environmentId={environmentId}
          name={name}
          provider={provider}
          readOnly={!canManage}
        />
      ) : (
        <div className="flex min-h-8 items-center gap-2">
          <p role="status" className="flex min-w-0 flex-1 items-center gap-2 text-muted-foreground">
            {step === "checking" || step === "installing" ? (
              <Spinner size="xs" className="shrink-0" />
            ) : null}
            {step === "installing"
              ? "Installing, about a minute…"
              : step === "checking"
                ? "Checking…"
                : step === "done"
                  ? "Signed in."
                  : "The download didn't work."}
          </p>
          {step === "installFailed" ? (
            <Button
              size="xs"
              variant="outline"
              aria-label={`Install: ${name}`}
              disabled={pending || !canManage}
              // The computer downloads Mistral again when it next checks it.
              onClick={() => void run(() => refresh({ environmentId, input: { instanceId } }))}
            >
              Try again
            </Button>
          ) : null}
        </div>
      )}
      {error ? (
        <p role="alert" className="py-1 text-destructive [overflow-wrap:anywhere]">
          {error}
        </p>
      ) : null}
      {step === "installing" || onClose === undefined ? null : (
        <div className="flex justify-end">
          <Button size="xs" variant="ghost-muted" onClick={onClose}>
            Close
          </Button>
        </div>
      )}
    </div>
  );
}

/** Mistral's sign-in: a page to open, after which Mistral tells the computer by itself. */
function MistralSignIn({
  environmentId,
  name,
  provider,
  readOnly,
}: {
  readonly environmentId: EnvironmentId;
  readonly name: string;
  readonly provider: ServerProvider;
  readonly readOnly: boolean;
}) {
  const { instanceId } = provider;
  const target = { environmentId, input: { instanceId } };
  const authQuery = useEnvironmentQuery(serverEnvironment.providerAuthState(target));
  const start = useAtomCommand(serverEnvironment.startProviderAuth, COMMANDS);
  const cancel = useAtomCommand(serverEnvironment.cancelProviderAuth, COMMANDS);
  const { pending, error, setError, run } = useSetupCommand();
  const auth = authQuery.data;
  const url =
    auth?.phase === "waiting" && auth.interaction?.type === "browser" ? auth.interaction.url : null;
  const flowId = auth?.flowId ?? null;
  const [startedHere, setStartedHere] = useState(false);
  // A sign-in started here that just finished waits for the computer's next check of Mistral.
  const finishing = startedHere && auth?.phase === "succeeded";
  const busy = auth?.phase === "starting" || auth?.phase === "verifying" || finishing;
  const problem =
    error ?? authQuery.error ?? (auth?.phase === "failed" ? (auth.message ?? null) : null);

  const open = async (page: string) => {
    const opened =
      isWebUrl(page) &&
      (await ensureLocalApi()
        .shell.openExternal(page)
        .then(
          () => true,
          () => false,
        ));
    if (!opened) {
      setError("Couldn't open the sign-in page. Copy the link and open it in your browser.");
    }
  };

  return (
    <>
      {url !== null ? (
        <div className="flex flex-wrap items-center gap-1.5 py-2">
          <Button size="sm" disabled={readOnly} onClick={() => void open(url)}>
            Open Mistral sign-in
            <ExternalLinkIcon className="size-3.5" />
          </Button>
          <Button
            aria-label="Copy sign-in link"
            size="icon-sm"
            variant="ghost-muted"
            onClick={() =>
              void writeTextToClipboard(url, namedClipboardTarget("Mistral sign-in link")).catch(
                () => setError("Couldn't copy the sign-in link."),
              )
            }
          >
            <CopyIcon />
          </Button>
          {flowId !== null ? (
            <Button
              size="sm"
              variant="ghost-muted"
              disabled={pending}
              onClick={() =>
                void run(() => cancel({ environmentId, input: { instanceId, flowId } }))
              }
            >
              Start over
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="flex min-h-8 items-center gap-2">
          <p role="status" className="flex min-w-0 flex-1 items-center gap-2 text-muted-foreground">
            {busy || auth === null ? <Spinner size="xs" className="shrink-0" /> : null}
            {auth?.phase === "starting"
              ? "Getting your sign-in link…"
              : auth?.phase === "verifying" || finishing
                ? "Checking your account…"
                : auth === null
                  ? "Checking…"
                  : "Sign in with your Mistral account."}
          </p>
          {busy || auth === null ? null : (
            <Button
              size="xs"
              variant="outline"
              aria-label={`Sign in: ${name}`}
              disabled={pending || readOnly}
              onClick={() => {
                setStartedHere(true);
                void run(() => start(target));
              }}
            >
              {auth.phase === "failed" ? "Try again" : "Sign in"}
            </Button>
          )}
        </div>
      )}
      {problem ? (
        <p role="alert" className="py-1 text-destructive [overflow-wrap:anywhere]">
          {problem}
        </p>
      ) : null}
    </>
  );
}
