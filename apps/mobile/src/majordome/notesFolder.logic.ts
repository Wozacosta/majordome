import type { VaultChoice } from "./today.logic";

export const SHOW_PREFIX = "show:";
export const BRING_PREFIX = "bring:";

const refOf = (vault: Pick<VaultChoice, "environmentId" | "projectId">) =>
  JSON.stringify([vault.environmentId, vault.projectId]);

/**
 * The picker's menu: each notes folder, the shown one ticked, then for each other folder on the
 * shown one's computer the way to bring its topics into the shown one.
 */
export function notesFolderMenu(
  choices: ReadonlyArray<VaultChoice>,
  shown: Pick<VaultChoice, "environmentId" | "projectId">,
): ReadonlyArray<{ readonly id: string; readonly title: string; readonly state?: "on" | "off" }> {
  const isShown = (vault: VaultChoice) => refOf(vault) === refOf(shown);
  return [
    ...choices.map((vault) => ({
      id: `${SHOW_PREFIX}${refOf(vault)}`,
      title: vault.title,
      state: isShown(vault) ? ("on" as const) : ("off" as const),
    })),
    ...choices
      .filter((vault) => !isShown(vault) && vault.environmentId === shown.environmentId)
      .map((vault) => ({
        id: `${BRING_PREFIX}${refOf(vault)}`,
        title: `Bring “${vault.title}” into these notes…`,
      })),
  ];
}

/** The folder a menu event names, with what to do with it; null for anything else. */
export function notesFolderAction(
  choices: ReadonlyArray<VaultChoice>,
  event: string,
): { readonly do: "show" | "bring"; readonly vault: VaultChoice } | null {
  const action = event.startsWith(SHOW_PREFIX)
    ? ("show" as const)
    : event.startsWith(BRING_PREFIX)
      ? ("bring" as const)
      : null;
  if (action === null) return null;
  const ref = event.slice((action === "show" ? SHOW_PREFIX : BRING_PREFIX).length);
  const vault = choices.find((candidate) => refOf(candidate) === ref);
  return vault === undefined ? null : { do: action, vault };
}
