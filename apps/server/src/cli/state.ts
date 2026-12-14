import * as Console from "effect/Console";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import { Command, Flag } from "effect/cli";

import { MajordomeState } from "../majordome/MajordomeStateReport.ts";
import { projectLocationFlags } from "./config.ts";
import { jsonFlag, printJson, reportThreadErrors, withThreadTools } from "./thread.ts";

const INDENT = "  ";

const section = (title: string, lines: ReadonlyArray<string>) => [
  title,
  ...(lines.length === 0 ? [`${INDENT}none`] : lines.map((line) => `${INDENT}${line}`)),
];

/** `majord state`'s text: one block per part, what screens may hide first. */
export function formatMajordomeState(state: MajordomeState): string {
  const app = state.app;
  const header =
    app === null
      ? `Majordome, checked ${state.checkedAt}`
      : [
          `${app.label}${app.hosted ? ` (hosted by Majordome${app.hostedKind === null ? "" : `, ${app.hostedKind}`})` : ""}`,
          `Majordome ${app.serverVersion}`,
          `${app.platform.os} ${app.platform.arch}`,
          app.startedAt === null ? null : `started ${app.startedAt}`,
          `checked ${state.checkedAt}`,
        ]
          .filter((part) => part !== null)
          .join(" · ");

  const scan = state.recentFailures;
  const failures =
    scan === null
      ? ["could not be read"]
      : [
          ...(scan.complete
            ? []
            : [
                scan.coveredFrom === null
                  ? "No trace file was found, so nothing is known."
                  : `The kept trace files only reach back to ${scan.coveredFrom}.`,
              ]),
          ...scan.failures.flatMap((failure) => [
            `${failure.count}× ${failure.name}, last at ${failure.lastAt}`,
            `${INDENT}${failure.message}`,
            ...(failure.alsoIn.length === 0
              ? []
              : [`${INDENT}also in: ${failure.alsoIn.join(", ")}`]),
          ]),
          ...(scan.leftOut === 0 ? [] : [`and ${scan.leftOut} rarer kinds left out`]),
        ];

  const unreadable = state.unreadable.map((entry) => `${entry.part}: ${entry.reason}`);

  const keepInStep =
    state.keepInStep === null
      ? ["could not be read"]
      : state.keepInStep.flatMap((entry) => [
          `${entry.title ?? entry.path}: ${entry.summary}`,
          ...(entry.link === null
            ? []
            : [
                `${INDENT}${entry.link.url}, last in step ${entry.link.lastInStepAt ?? "never"}${entry.link.needsReconnect ? ", needs linking again" : ""}${entry.link.misses > 0 ? `, ${entry.link.misses} missed in a row` : ""}`,
              ]),
          ...(entry.syncRunning ? [`${INDENT}busy now`] : []),
        ]);

  const status = state.notesFolderStatus;
  const notesFolder =
    status === null
      ? []
      : [
          ...(status.backup === null ? [] : [`Backup: ${status.backup.summary}`]),
          ...(status.backup === null || status.backup.problem === null
            ? []
            : [`Backup problem: ${status.backup.problem}`]),
          ...(status.routines === null
            ? []
            : [
                `Routines run on ${status.routines.runBy}${status.routines.blocked === null ? "" : `: ${status.routines.blocked}`}`,
              ]),
        ];

  const serverMove = (() => {
    const record = state.serverMove;
    if (record === null) return [];
    const move = record.move;
    const removal = record.removal;
    const kind =
      move === null
        ? ""
        : move.own
          ? "your own server"
          : move.hosted
            ? "hosted by Majordome"
            : "made by Majordome";
    return [
      ...(move === null
        ? []
        : [
            `${move.notesFolder} → ${move.server.label ?? move.server.name ?? "a server"} (${kind}): ${move.phase}, started ${move.startedAt}`,
            ...(move.server.url === null ? [] : [`${INDENT}${move.server.url}`]),
            `${INDENT}steps: ${move.steps.map((step) => `${step.id} ${step.state}`).join(", ")}`,
            ...move.steps.flatMap((step) =>
              step.problem === null ? [] : [`${INDENT}${step.id}: ${step.problem}`],
            ),
            `${INDENT}routines ${move.routinesOnServer ? "run on the server" : "stay here"}`,
          ]),
      ...(removal === null
        ? []
        : [
            `Last removal at ${removal.at}${removal.did.length === 0 ? "" : `: ${removal.did.join("; ")}`}`,
            ...removal.problems.map((problem) => `${INDENT}problem: ${problem}`),
          ]),
    ];
  })();

  const standing = state.hostedStanding;
  const hosted =
    standing === null
      ? []
      : [
          `${standing.address} (${standing.because}): ${
            standing.stopped
              ? `stopped, its subscription ended${standing.deleteAt === null ? "" : `; its notes are deleted on ${standing.deleteAt}`}`
              : "not stopped for an ended subscription"
          }`,
        ];

  const clients =
    state.connectedClients === null
      ? ["could not be read"]
      : state.connectedClients.map(
          (client) =>
            `${client.label ?? "Unnamed"} (${[client.kind, client.os, client.browser].filter((part) => part !== null).join(", ")}): ${
              client.connectedNow ? "connected now" : `last seen ${client.lastSeenAt ?? "never"}`
            }, until ${client.expiresAt}`,
        );

  const accounts =
    state.aiAccounts === null
      ? ["could not be read"]
      : state.aiAccounts.map(
          (account) =>
            `${account.ai} (${account.instanceId}): ${account.enabled ? account.signIn : "turned off"}, ${account.state}${account.message === null ? "" : `: ${account.message}`}`,
        );

  return [
    header,
    ...(app === null ? [] : [`Home: ${app.home}`]),
    "",
    ...section(
      "Failures in the last 24 hours",
      scan !== null && scan.complete && scan.failures.length === 0 ? [] : failures,
    ),
    "",
    ...section("Could not read", unreadable),
    "",
    ...section("Keeping notes in step", [...keepInStep, ...notesFolder]),
    "",
    ...section("Server move", serverMove),
    "",
    ...section("Hosted server", hosted),
    "",
    ...section("Connected devices and apps", clients),
    "",
    ...section("AI accounts", accounts),
  ].join("\n");
}

export const majordStateCommand = Command.make("state", {
  ...projectLocationFlags,
  project: Flag.String("project").pipe(
    Flag.withDescription("The notes folder's project id, for its backup and routines."),
    Flag.optional,
  ),
  json: jsonFlag,
}).pipe(
  Command.withDescription(
    "Show what this Majordome records: notes folders, server moves, devices, AI accounts and recent failures.",
  ),
  Command.withHandler(({ baseDir, project, json }) =>
    withThreadTools(
      // Full access, like `t3 thread`: the report lists who is connected, which only the owner sees.
      { baseDir, json, clientLabel: "majord state" },
      Effect.fn("cli.state")(function* (tools) {
        const state = yield* tools.call(
          "get_majordome_state",
          Option.match(project, { onNone: () => ({}), onSome: (projectId) => ({ projectId }) }),
          MajordomeState,
        );
        if (json) return yield* printJson(state);
        yield* Console.log(formatMajordomeState(state));
      }),
    ).pipe(reportThreadErrors),
  ),
);
