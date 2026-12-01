import type { EnvironmentId, ProjectId } from "@t3tools/contracts";

/** One computer's copy of a notes folder, as much as "Bring these notes into…" needs of it. */
export interface NotesFolderRef {
  readonly environmentId: EnvironmentId;
  readonly projectId: ProjectId;
  readonly title: string;
  readonly brainId: string | null;
}

/** The notes folders `from` can be brought into: the others on the same computer. */
export function bringTargets(
  copies: ReadonlyArray<NotesFolderRef>,
  from: Pick<NotesFolderRef, "environmentId" | "projectId">,
): ReadonlyArray<NotesFolderRef> {
  return copies.filter(
    (copy) => copy.environmentId === from.environmentId && copy.projectId !== from.projectId,
  );
}

/**
 * A server that holds this computer's notes and also notes of its own, usually the ones it
 * started with before the move: those, and the copy of this computer's notes they can join.
 * Null when the server holds only one of the two.
 */
export function serverOwnNotes(
  copies: ReadonlyArray<NotesFolderRef>,
  server: EnvironmentId,
  thisComputer: EnvironmentId | null,
): { readonly into: NotesFolderRef; readonly own: ReadonlyArray<NotesFolderRef> } | null {
  if (thisComputer === null || thisComputer === server) return null;
  const yours = new Set(
    copies.flatMap((copy) =>
      copy.environmentId === thisComputer && copy.brainId !== null ? [copy.brainId] : [],
    ),
  );
  const onServer = copies.filter((copy) => copy.environmentId === server);
  const into = onServer.find((copy) => copy.brainId !== null && yours.has(copy.brainId));
  const own = onServer.filter((copy) => copy.brainId === null || !yours.has(copy.brainId));
  return into === undefined || own.length === 0 ? null : { into, own };
}
