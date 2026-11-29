import { useAtomValue } from "@effect/atom-react";
import {
  type AtomCommandResult,
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import type {
  EnvironmentId,
  OrchestrationV2ProjectedTurnItem,
  ThreadId,
  TurnItemId,
} from "@t3tools/contracts";
import {
  ownerRequestAnswers,
  ownerRequestFailureMessage,
  type OwnerRequestKind,
  ownerRequestView,
} from "@t3tools/shared/majordomeOwnerRequests";
import { useRef, useState } from "react";
import { View, type ColorValue } from "react-native";

import { SymbolView, type AppSymbolName } from "../components/ui/AppSymbol";
import { AppText as Text } from "../components/ui/AppText";
import { Button } from "../components/ui/Button";
import { useAtomCommand } from "../state/use-atom-command";
import { AskingButlerCat, type CatReaction, catReacts } from "./ButlerCat";
import { majordomeEnvironment } from "./state";

const SYMBOLS: Readonly<Record<OwnerRequestKind, AppSymbolName>> = {
  approval: "exclamationmark.shield",
  private_document: { ios: "lock.doc", android: "lock" },
};

interface AnswerInput {
  readonly environmentId: EnvironmentId;
  readonly input: {
    readonly threadId: ThreadId;
    readonly turnItemId: TurnItemId;
    readonly allow: boolean;
  };
}

// The failure may quote the request; keep it out of the console.
const QUIET = { reportFailure: false, reportDefect: false } as const;

/**
 * The assistant asks before it changes a setting, or before it opens one private document: the
 * owner allows it or says no. Afterwards the card is one line that says how it ended.
 */
export function OwnerRequestCard(props: {
  readonly kind: OwnerRequestKind;
  readonly environmentId: EnvironmentId;
  readonly projectedItem: OrchestrationV2ProjectedTurnItem;
  readonly iconColor: ColorValue;
}) {
  const { item, visibility } = props.projectedItem;
  const [reaction, setReaction] = useState<CatReaction>(null);
  if (item.type !== "secret_request") return null;
  const view = ownerRequestView(props.kind, item, visibility);
  if (view.state === "settled") {
    const icon: AppSymbolName =
      view.outcome === "waiting"
        ? SYMBOLS[props.kind]
        : view.outcome === "allowed"
          ? "checkmark"
          : "minus";
    return (
      <View className="mb-3 min-h-9 flex-row items-center gap-2 px-1">
        <SymbolView name={icon} size={13} tintColor={props.iconColor} type="monochrome" />
        <Text className="flex-1 font-sans text-sm text-foreground-muted" numberOfLines={2}>
          {view.line}
        </Text>
      </View>
    );
  }
  const Answers = props.kind === "approval" ? SettingChangeAnswers : PrivateDocumentAnswers;
  return (
    <View className="mb-3 gap-3 rounded-[20px] border border-border bg-card-alt p-4">
      <View className="gap-1">
        <View className="flex-row items-center gap-3">
          <AskingButlerCat requestKey={item.id} size={44} reaction={reaction} />
          <Text
            accessibilityRole="header"
            className="flex-1 font-t3-bold text-base text-foreground"
          >
            {view.title}
          </Text>
        </View>
        {view.reason !== null ? (
          <Text className="font-sans text-sm leading-5 text-foreground-muted" selectable>
            {view.reason}
          </Text>
        ) : null}
      </View>
      <Answers
        environmentId={props.environmentId}
        threadId={item.threadId}
        turnItemId={item.id}
        onReact={setReaction}
      />
      <Text className="font-sans text-xs text-foreground-muted">{view.note}</Text>
    </View>
  );
}

interface AnswersProps {
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  readonly turnItemId: TurnItemId;
  readonly onReact: (reaction: CatReaction) => void;
}

function SettingChangeAnswers(props: AnswersProps) {
  const answer = useAtomCommand(majordomeEnvironment.answerApproval, {
    label: "answer approval",
    ...QUIET,
  });
  const canAnswer = useAtomValue(
    majordomeEnvironment.answerApproval.permissionAtom(props.environmentId),
  );
  return <AnswerButtons {...props} kind="approval" canAnswer={canAnswer} answer={answer} />;
}

function PrivateDocumentAnswers(props: AnswersProps) {
  const answer = useAtomCommand(majordomeEnvironment.answerPrivateDocumentRequest, {
    label: "answer private document request",
    ...QUIET,
  });
  const canAnswer = useAtomValue(
    majordomeEnvironment.answerPrivateDocumentRequest.permissionAtom(props.environmentId),
  );
  return <AnswerButtons {...props} kind="private_document" canAnswer={canAnswer} answer={answer} />;
}

function AnswerButtons(
  props: AnswersProps & {
    readonly kind: OwnerRequestKind;
    readonly canAnswer: boolean;
    readonly answer: (input: AnswerInput) => Promise<AtomCommandResult<unknown, unknown>>;
  },
) {
  const labels = ownerRequestAnswers(props.kind);
  const [sending, setSending] = useState<"allow" | "deny" | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Two taps can both land before a render.
  const inFlight = useRef(false);
  if (!props.canAnswer) {
    return <Text className="font-sans text-sm text-foreground-muted">{labels.cannotAnswer}</Text>;
  }
  const send = async (allow: boolean) => {
    if (inFlight.current) return;
    inFlight.current = true;
    props.onReact(allow ? "accept" : "decline");
    setSending(allow ? "allow" : "deny");
    setError(null);
    await catReacts(allow ? "accept" : "decline");
    const result = await props.answer({
      environmentId: props.environmentId,
      input: { threadId: props.threadId, turnItemId: props.turnItemId, allow },
    });
    inFlight.current = false;
    setSending(null);
    if (result._tag === "Failure") props.onReact(null);
    if (result._tag === "Failure" && !isAtomCommandInterrupted(result)) {
      setError(ownerRequestFailureMessage(props.kind, squashAtomCommandFailure(result)));
    }
  };
  return (
    <View className="gap-2">
      <Button
        label={labels.allow}
        tone="primary"
        fullWidth
        disabled={sending !== null}
        loading={sending === "allow"}
        onPress={() => void send(true)}
      />
      <Button
        label={labels.deny}
        fullWidth
        disabled={sending !== null}
        loading={sending === "deny"}
        onPress={() => void send(false)}
      />
      {error !== null ? (
        <Text
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          className="font-sans text-sm text-danger-foreground"
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}
