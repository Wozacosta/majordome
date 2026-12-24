import { useAtomValue } from "@effect/atom-react";
import type { MajordomeReadyTopic } from "@t3tools/contracts";
import { AsyncResult } from "effect/reactivity";
import { useEffect, useMemo } from "react";

import { useProjects } from "../state/entities";
import { useWorkspaceEnvironments } from "../state/workspace";
import { vaultBackupStatusesAtom, vaultTopicsAtom } from "./state";
import { finishedTopics } from "./topic.logic";
import {
  pickVault,
  topicRows,
  type FinishedTopic,
  type TodayStore,
  type TopicRow,
  type VaultChoice,
} from "./today.logic";
import { updateTodayStore } from "./todayStore";

const sameRows = <T>(left: ReadonlyArray<T>, right: ReadonlyArray<T>) =>
  JSON.stringify(left) === JSON.stringify(right);

/**
 * The notes folder among the listed projects and its topics, or what this phone last saw of both
 * when the server cannot be reached.
 */
export function useVault(store: TodayStore | null): {
  readonly vault: TodayStore["vault"];
  readonly topics: ReadonlyArray<TopicRow>;
  readonly finished: ReadonlyArray<FinishedTopic>;
  /** The ready-made topics not added yet; none while the server cannot be reached. */
  readonly readyTopics: ReadonlyArray<MajordomeReadyTopic>;
  /** Every notes folder the phone could show; more than one where a computer holds several. */
  readonly choices: ReadonlyArray<VaultChoice>;
  /** The gist of each routine's latest reply, by the thread id of the chat it keeps. */
  readonly routinePreviews: ReadonlyMap<string, string>;
} {
  const projects = useProjects().filter((project) => !project.archivedAt && !project.isScratch);
  const key = JSON.stringify(projects.map((project) => [project.environmentId, project.id]));
  const results = useAtomValue(vaultTopicsAtom(key));
  const vaultIndexes = results.flatMap((result, at) =>
    AsyncResult.getOrElse(result, () => null)?.isVault === true ? [at] : [],
  );
  // Asked only where there is a choice to make: which folder follows the owner's computer.
  const statuses = useAtomValue(
    vaultBackupStatusesAtom(
      JSON.stringify(
        vaultIndexes.length > 1
          ? vaultIndexes.map((at) => [projects[at]!.environmentId, projects[at]!.id])
          : [],
      ),
    ),
  );
  // No memo of its own: the compiler keeps it while the folders and their statuses are the same.
  const choices = vaultIndexes.map((at, position): VaultChoice => {
    const status = statuses[position];
    return {
      environmentId: projects[at]!.environmentId,
      projectId: projects[at]!.id,
      title: projects[at]!.title,
      linked:
        status === undefined || status._tag === "Initial"
          ? undefined
          : AsyncResult.getOrElse(status, () => null)?.peer != null,
    };
  });
  const last = store?.vault ?? null;
  const lastIndex =
    last === null
      ? -1
      : projects.findIndex(
          (project) =>
            project.environmentId === last.environmentId && project.id === last.projectId,
        );
  const lastConnection = useWorkspaceEnvironments().find(
    (environment) => environment.isEnabled && environment.environmentId === last?.environmentId,
  )?.connectionState;
  // Only while its computer may still answer: one that is off gives way to the others.
  const lastPending =
    results[lastIndex]?._tag === "Initial" &&
    (lastConnection === "connecting" || lastConnection === "connected");
  const picked = pickVault(choices, store?.chosenVault, last, lastPending);
  const index =
    picked === null
      ? -1
      : projects.findIndex(
          (project) =>
            project.environmentId === picked.environmentId && project.id === picked.projectId,
        );
  const found = index === -1 ? undefined : projects[index];
  const listed = index === -1 ? null : AsyncResult.getOrElse(results[index]!, () => null);
  const topics = listed ? topicRows(listed.topics) : null;
  const finishedKey = JSON.stringify(
    listed ? finishedTopics(listed.topics) : (store?.finished ?? []),
  );
  const readyKey = JSON.stringify(listed?.readyTopics ?? []);
  const previewsKey = JSON.stringify(listed?.routinePreviews ?? {});
  const foundEnvironmentId = found?.environmentId;
  const foundProjectId = found?.id;
  const topicsKey = topics === null ? null : JSON.stringify(topics);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- writes the folder and its topics to the phone's file so they show offline
  useEffect(() => {
    if (foundEnvironmentId === undefined || foundProjectId === undefined || topicsKey === null) {
      return;
    }
    const rows = JSON.parse(topicsKey) as ReadonlyArray<TopicRow>;
    const closed = JSON.parse(finishedKey) as ReadonlyArray<FinishedTopic>;
    updateTodayStore((current) =>
      current.vault?.environmentId === foundEnvironmentId &&
      current.vault.projectId === foundProjectId &&
      sameRows(current.topics, rows) &&
      sameRows(current.finished ?? [], closed)
        ? current
        : {
            ...current,
            vault: { environmentId: foundEnvironmentId, projectId: foundProjectId },
            topics: rows,
            finished: closed,
          },
    );
  }, [foundEnvironmentId, foundProjectId, topicsKey, finishedKey]);
  // The same rows by value keep one identity, so the lists drawn from them are not redrawn.
  const shownKey = found && topicsKey !== null ? topicsKey : JSON.stringify(store?.topics ?? []);
  const shown = useMemo(() => JSON.parse(shownKey) as ReadonlyArray<TopicRow>, [shownKey]);
  const finished = useMemo(
    () => JSON.parse(finishedKey) as ReadonlyArray<FinishedTopic>,
    [finishedKey],
  );
  const vaultKey = JSON.stringify(
    found ? { environmentId: found.environmentId, projectId: found.id } : (store?.vault ?? null),
  );
  const vault = useMemo(() => JSON.parse(vaultKey) as TodayStore["vault"], [vaultKey]);
  const readyTopics = useMemo(
    () => JSON.parse(readyKey) as ReadonlyArray<MajordomeReadyTopic>,
    [readyKey],
  );
  const routinePreviews = useMemo(
    () => new Map(Object.entries(JSON.parse(previewsKey) as Record<string, string>)),
    [previewsKey],
  );
  return { vault, topics: shown, finished, readyTopics, choices, routinePreviews };
}
