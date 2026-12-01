import { useAtomValue } from "@effect/atom-react";
import { squashAtomCommandFailure } from "@t3tools/client-runtime/state/runtime";
import { useState } from "react";
import { View } from "react-native";

import { SymbolView } from "../components/ui/AppSymbol";
import { AppText as Text } from "../components/ui/AppText";
import * as Dialog from "../components/ui/Dialog";
import { Menu } from "../components/ui/Menu";
import { useAtomCommand } from "../state/use-atom-command";
import { notesFolderAction, notesFolderMenu } from "./notesFolder.logic";
import { majordomeEnvironment } from "./state";
import type { VaultChoice } from "./today.logic";
import { todayStoreAtom, updateTodayStore } from "./todayStore";
import { useVault } from "./useVault";

/**
 * Which notes folder home shows, where the phone could show several: a tap lists them, and
 * offers to bring another folder's topics into the shown one. Nothing where there is one folder.
 */
export function NotesFolderPicker() {
  const { vault, choices } = useVault(useAtomValue(todayStoreAtom));
  const bring = useAtomCommand(majordomeEnvironment.bringNotes, { reportFailure: false });
  const [busy, setBusy] = useState(false);
  const shown = choices.find(
    (choice) =>
      choice.environmentId === vault?.environmentId && choice.projectId === vault.projectId,
  );
  if (shown === undefined || choices.length < 2) return null;

  const bringNow = async (from: VaultChoice) => {
    setBusy(true);
    const result = await bring({
      environmentId: shown.environmentId,
      input: { projectId: shown.projectId, fromProjectId: from.projectId },
    });
    setBusy(false);
    if (result._tag === "Success") {
      const count = result.value.topics.length;
      Dialog.alert(
        count === 1
          ? `1 topic is now in “${shown.title}”`
          : `${count} topics are now in “${shown.title}”`,
        `“${from.title}” is archived: hidden, with everything in it kept.`,
      );
      return;
    }
    const error = squashAtomCommandFailure(result);
    Dialog.alert(
      `Could not bring “${from.title}” over`,
      error instanceof Error && error.message !== ""
        ? error.message
        : "Check that your computer can be reached, then try again.",
    );
  };

  return (
    <Menu
      accessible
      accessibilityRole="button"
      accessibilityLabel={`Notes folder: ${shown.title}`}
      actions={notesFolderMenu(choices, shown).map((action) => ({
        ...action,
        attributes: { disabled: busy },
      }))}
      onPressAction={({ nativeEvent }) => {
        const action = notesFolderAction(choices, nativeEvent.event);
        if (action === null) return;
        const { vault: picked } = action;
        if (action.do === "show") {
          updateTodayStore((current) => ({
            ...current,
            chosenVault: { environmentId: picked.environmentId, projectId: picked.projectId },
          }));
          return;
        }
        Dialog.alert(
          `Bring “${picked.title}” into “${shown.title}”?`,
          `Its topics come over with their notes and chats. Nothing in “${shown.title}” is written over. “${picked.title}” is then archived: hidden, with everything in it kept.`,
          [
            { text: "Bring over", onPress: () => void bringNow(picked) },
            { text: "Cancel", style: "cancel" },
          ],
        );
      }}
    >
      <View className="min-h-9 flex-row items-center gap-1.5 self-start rounded-full bg-subtle px-3">
        <SymbolView name="folder" size={14} tintColorClassName="accent-icon" />
        <Text numberOfLines={1} className="max-w-56 text-sm text-foreground">
          {shown.title}
        </Text>
        <SymbolView name="chevron.down" size={10} tintColorClassName="accent-chevron" />
      </View>
    </Menu>
  );
}
