import { useAtomValue } from "@effect/atom-react";
import { Atom } from "effect/reactivity";

import { openSettings } from "../features/settings/settings-navigation";
import type { RootStackNavigation } from "../lib/root-stack-reset";
import { savedConnectionsByIdAtom } from "../state/use-remote-environment-registry";
import { buyServer } from "./hostedSignup";
import { endedComputerIds } from "./serverEnded.logic";
import { endedServerAtom } from "./serverOffer";

const endedComputersAtom = Atom.make((get) => {
  const ended = get(endedServerAtom);
  if (ended === null) return null;
  const ids = endedComputerIds(ended, Object.values(get(savedConnectionsByIdAtom)));
  return ids.length === 0 ? null : { ids, notesDeletedAt: ended.deleteAt };
}).pipe(Atom.withLabel("majordome:ended-computers"));

/**
 * Which of this phone's computers are the account's Majordome server whose subscription ended,
 * and when its notes go. Null when there is none, or when the phone cannot know: signed out, or
 * the account never answered.
 */
export function useEndedComputers() {
  return useAtomValue(endedComputersAtom);
}

/** Opens the server's page and starts paying for it again, the way this phone pays. */
export function subscribeAgain(navigation: RootStackNavigation): void {
  openSettings(navigation, "SettingsHostedSignup");
  void buyServer();
}
