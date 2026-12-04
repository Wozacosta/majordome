import { useAtomValue } from "@effect/atom-react";
import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import type { EnvironmentId, ProjectId } from "@t3tools/contracts";
import { soleLink } from "@t3tools/shared/majordomeReadingList";
import { useNavigation } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { useState } from "react";

import { Button } from "../components/ui/Button";
import * as Dialog from "../components/ui/Dialog";
import { useAtomCommand } from "../state/use-atom-command";
import { clearComposerDraftContent } from "../state/use-composer-drafts";
import { openReadingList } from "./homeNavigation";
import { majordomeEnvironment } from "./state";

let justSaved = false;

/** True once after a link was saved from a new chat: the list then opens on the link, not on Next. */
export function takeLinkJustSaved(): boolean {
  const taken = justSaved;
  justSaved = false;
  return taken;
}

/**
 * In a new chat whose message is one link and nothing else, shared from another app or pasted:
 * saves the link to the reading list instead of asking about it, and shows it there.
 */
export function SaveLinkToReadingList(props: {
  readonly environmentId: EnvironmentId;
  readonly projectId: ProjectId;
  readonly draftKey: string | null;
  readonly message: string;
  readonly hasAttachments: boolean;
  readonly connected: boolean;
}) {
  const { environmentId, projectId, draftKey } = props;
  const navigation = useNavigation();
  const canChange = useAtomValue(majordomeEnvironment.addReadingItem.permissionAtom(environmentId));
  const addItem = useAtomCommand(majordomeEnvironment.addReadingItem, {
    reportFailure: false,
    reportDefect: false,
  });
  const [saving, setSaving] = useState(false);
  const link = props.hasAttachments ? null : soleLink(props.message);
  if (link === null || draftKey === null || !canChange || !props.connected) return null;

  const save = async () => {
    void Haptics.selectionAsync();
    setSaving(true);
    const result = await addItem({ environmentId, input: { projectId, text: link } });
    setSaving(false);
    if (result._tag === "Failure") {
      if (isAtomCommandInterrupted(result)) return;
      const error = squashAtomCommandFailure(result);
      Dialog.alert(
        "Could not save it",
        error instanceof Error && error.message !== "" ? error.message : "Try again.",
      );
      return;
    }
    clearComposerDraftContent(draftKey);
    justSaved = true;
    openReadingList(navigation);
  };

  return (
    <Button
      label="Save to reading list"
      icon="book"
      size="compact"
      loading={saving}
      disabled={saving}
      onPress={() => void save()}
    />
  );
}
