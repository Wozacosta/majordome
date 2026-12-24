import { useAtomValue } from "@effect/atom-react";
import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import {
  AuthProvidersManageScope,
  type EnvironmentId,
  isManagedDriverAllowed,
} from "@t3tools/contracts";
import { AsyncResult } from "effect/reactivity";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { SymbolView } from "../components/ui/AppSymbol";
import { AppText as Text } from "../components/ui/AppText";
import { Button } from "../components/ui/Button";
import { cn } from "../lib/cn";
import { MajordomeAiAccount } from "../features/settings/SettingsProviderAccountsRouteScreen";
import { useProjects } from "../state/entities";
import { serverEnvironment } from "../state/server";
import { useEnvironmentScope } from "../state/session";
import { useAtomCommand } from "../state/use-atom-command";
import { AiAccountDisclaimer } from "./AiAccountRisk";
import { assistantAis, assistantStanding, listedAssistantAis } from "./assistantAi.logic";
import {
  Card,
  ClaudeSignInCard,
  claudeSignInStepAtom,
  Problem,
  useMachineName,
} from "./ClaudeSignInCard";
import { AI_LATER, finishSteps, type FinishStepStatus } from "./finishSetup.logic";
import { openSetupPage, SETUP_FAILED, SETUP_NOT_ALLOWED } from "./hostedSignup";
import { majordomeEnvironment, vaultTopicsAtom } from "./state";

/**
 * The AI the assistant answers with, signed in on the phone: Claude, ChatGPT, Gemini or Mistral while none
 * is, then only the ones that are. With `onlyWhenNeeded` nothing shows unless a sign-in here is
 * what the assistant is waiting for.
 */
export function AssistantSetup(props: {
  readonly environmentId: EnvironmentId;
  readonly onlyWhenNeeded?: boolean;
  readonly className?: string;
}) {
  const { environmentId } = props;
  const machine = useMachineName(environmentId);
  const policy = useAtomValue(serverEnvironment.configValueAtom(environmentId))?.managedPolicy;
  const providers = useAtomValue(serverEnvironment.providersValueAtom(environmentId))?.filter(
    (provider) => isManagedDriverAllowed(policy, provider.driver),
  );
  const allowed = useEnvironmentScope(environmentId, AuthProvidersManageScope);
  const claudeStep = useAtomValue(claudeSignInStepAtom(environmentId));
  const waiting = allowed && assistantStanding(providers) === "choose";
  if (props.onlyWhenNeeded && !waiting && claudeStep.kind === "idle") return null;
  if (providers == null) {
    return (
      <View className={props.className}>
        <Card>
          <Text textRole="footnote" className="text-foreground-muted">
            Checking…
          </Text>
        </Card>
      </View>
    );
  }
  // A Claude sign-in under way keeps its card when another AI gets ready meanwhile.
  const ais = claudeStep.kind === "idle" ? listedAssistantAis(providers) : assistantAis(providers);
  return (
    <View className={cn("gap-4", props.className)}>
      {ais.map((ai) =>
        ai.provider.driver === "claudeAgent" ? (
          <ClaudeSignInCard key={ai.provider.instanceId} environmentId={environmentId} />
        ) : allowed ? (
          <View
            key={ai.provider.instanceId}
            className="overflow-hidden rounded-[22px] border border-border bg-card"
          >
            <MajordomeAiAccount
              environment={{ environmentId, label: machine }}
              provider={ai.provider}
              prominent
            />
          </View>
        ) : null,
      )}
      <AiAccountDisclaimer />
    </View>
  );
}

/** Whether the computer already has a notes folder among its projects. */
function useHasNotes(environmentId: EnvironmentId): boolean {
  const projects = useProjects().filter(
    (project) =>
      project.environmentId === environmentId && !project.archivedAt && !project.isScratch,
  );
  const key = JSON.stringify(projects.map((project) => [project.environmentId, project.id]));
  return useAtomValue(vaultTopicsAtom(key)).some(
    (result) => AsyncResult.getOrElse(result, () => null)?.isVault === true,
  );
}

function StepHeading(props: {
  readonly number: number;
  readonly title: string;
  readonly status: FinishStepStatus;
  readonly value?: string | null;
  /** Given where the answer can be taken back. */
  readonly onReopen?: (() => void) | undefined;
}) {
  const { status } = props;
  const heading = (
    <View className="min-h-11 flex-row items-center gap-3">
      <View
        className={cn(
          "size-7 items-center justify-center rounded-full",
          status === "done" ? "bg-primary" : "border-2",
          status === "now" && "border-primary",
          status === "later" && "border-border",
        )}
      >
        {status === "done" ? (
          <SymbolView name="checkmark" size={13} tintColorClassName="accent-primary-foreground" />
        ) : (
          <Text
            textRole="footnote"
            className={cn(
              "font-t3-bold",
              status === "now" ? "text-primary-text" : "text-foreground-tertiary",
            )}
          >
            {props.number}
          </Text>
        )}
      </View>
      <Text
        accessibilityRole="header"
        textRole="headline"
        className={cn(
          "min-w-0 flex-1 font-t3-bold",
          status === "now" ? "text-foreground" : "text-foreground-muted",
        )}
      >
        {props.title}
      </Text>
      {props.value == null ? null : (
        <Text
          numberOfLines={1}
          className={cn(
            "max-w-[55%] shrink",
            props.onReopen === undefined ? "text-foreground" : "text-primary-text",
          )}
        >
          {props.value}
        </Text>
      )}
    </View>
  );
  return props.onReopen === undefined ? (
    heading
  ) : (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${props.title}, ${props.value ?? ""}`}
      onPress={props.onReopen}
    >
      {heading}
    </Pressable>
  );
}

/**
 * What is left before a computer can be used, done on the phone, one step open at a time: an
 * AI's sign-in, then a new notes folder. The computer's own page stays one tap away for what
 * the phone has no screen for.
 */
export function FinishSetup(props: {
  readonly environmentId: EnvironmentId;
  /** Given where the setup is a step to leave: called once the notes are there. */
  readonly onDone?: () => void;
}) {
  const { environmentId } = props;
  const hasNotes = useHasNotes(environmentId);
  const providers = useAtomValue(serverEnvironment.providersValueAtom(environmentId));
  const claudeStep = useAtomValue(claudeSignInStepAtom(environmentId));
  const startNotes = useAtomCommand(majordomeEnvironment.startNotes, { reportFailure: false });
  const [aiLater, setAiLater] = useState(false);
  const [starting, setStarting] = useState(false);
  const [opening, setOpening] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const steps = finishSteps({
    readyAis: assistantAis(providers)
      .filter((ai) => ai.state === "ready")
      .map((ai) => ai.name),
    aiLater,
    signingIn: claudeStep.kind !== "idle",
    hasNotes,
  });

  const start = async () => {
    setStarting(true);
    setProblem(null);
    const { locale, timeZone } = new Intl.DateTimeFormat().resolvedOptions();
    const result = await startNotes({
      environmentId,
      input: { folder: null, about: { language: locale, timeZone } },
    });
    setStarting(false);
    if (result._tag === "Success") {
      props.onDone?.();
    } else if (!isAtomCommandInterrupted(result)) {
      const error = squashAtomCommandFailure(result);
      setProblem(error instanceof Error ? error.message : "Your notes couldn't be started.");
    }
  };

  const openPage = async () => {
    setOpening(true);
    setProblem(null);
    const result = await openSetupPage(environmentId);
    setOpening(false);
    if (result !== "opened") setProblem(result === "notAllowed" ? SETUP_NOT_ALLOWED : SETUP_FAILED);
  };

  return (
    <View className="gap-5">
      <View className="gap-3">
        <StepHeading
          number={1}
          title="Your AI"
          status={steps.ai.status}
          value={steps.ai.value}
          onReopen={steps.ai.status === "later" ? () => setAiLater(false) : undefined}
        />
        {steps.ai.status === "now" ? (
          <>
            <Text className="text-foreground-muted">
              Sign in with the plan you already pay for. One is enough.
            </Text>
            <AssistantSetup environmentId={environmentId} />
            {claudeStep.kind === "idle" ? (
              <View className="-ml-5 flex-row">
                <Button
                  label={AI_LATER}
                  tone="text"
                  size="compact"
                  onPress={() => setAiLater(true)}
                />
              </View>
            ) : null}
          </>
        ) : null}
      </View>
      <View className="gap-3">
        <StepHeading number={2} title="Your notes" status={steps.notes.status} />
        {steps.notes.status === "now" ? (
          <>
            <Button
              label="Start new notes"
              tone="primary"
              fullWidth
              loading={starting}
              onPress={() => void start()}
            />
            <Problem text={problem} />
            <View className="-ml-5 flex-row">
              <Button
                label="Restore a backup or use notes you have"
                tone="text"
                size="compact"
                icon="safari"
                loading={opening}
                onPress={() => void openPage()}
              />
            </View>
          </>
        ) : null}
      </View>
      {steps.canLeave && props.onDone !== undefined ? (
        <Button label="Start chatting" tone="primary" fullWidth onPress={props.onDone} />
      ) : null}
    </View>
  );
}
