/**
 * What this Majordome install thinks, in one read: the facts a settings page is drawn from, side
 * by side, so the gap between what a page says and what is true shows without opening a dozen
 * files. Read-only: it writes nothing, starts nothing, and calls out only to ask the service that
 * makes Majordome servers about one of them. It never holds a token, key or credential hash.
 */

import { ProjectId } from "@t3tools/contracts";
import * as HostProcess from "@t3tools/shared/HostProcess";
import * as Cause from "effect/Cause";
import * as Clock from "effect/Clock";
import * as Context from "effect/Context";
import * as DateTime from "effect/DateTime";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import { HttpClient } from "effect/http";
import {
  HOSTED_SERVER_NAME,
  hostedServerKind,
  hostedServerName,
  majordomeAiProviderName,
} from "@t3tools/shared/majordome";

import * as EnvironmentAuth from "../auth/EnvironmentAuth.ts";
import * as ServerConfig from "../config.ts";
import * as ServerEnvironment from "../environment/ServerEnvironment.ts";
import * as ProjectStore from "../orchestration-v2/ProjectStore.ts";
import * as ProviderRegistry from "../provider/ProviderRegistry.ts";
import { readPersistedServerRuntimeState } from "../serverRuntimeState.ts";
import { readPublicUrl } from "../startupAccess.ts";
import { addressServiceUrl } from "./AnywhereAddress.ts";
import * as MajordomePeerSync from "./MajordomePeerSync.ts";
import * as MajordomeServerMove from "./MajordomeServerMove.ts";
import * as MajordomeSettings from "./MajordomeSettings.ts";
import { readHostedStanding } from "./peerRemote.ts";
import { recentTraceFailures } from "./traceFailures.ts";
import { VAULT_CONFIG_DIRNAME } from "./vaultConfig.ts";
import * as VaultLock from "./VaultLock.ts";

const FAILURE_WINDOW = Duration.hours(24);
const FAILURE_LIMIT = 30;

const When = Schema.NullOr(Schema.String);

const NotesFolder = Schema.Struct({
  projectId: ProjectId,
  title: Schema.String,
  path: Schema.String,
  archived: Schema.Boolean,
});

/**
 * What this install thinks, part by part. A part it could not read is null, and `unreadable` says
 * why; a part that does not apply is null with no reason.
 */
export const MajordomeState = Schema.Struct({
  checkedAt: Schema.String,
  app: Schema.NullOr(
    Schema.Struct({
      serverVersion: Schema.String,
      environmentId: Schema.String,
      /** The name the apps show for this server. */
      label: Schema.String,
      platform: Schema.Struct({
        os: Schema.String,
        arch: Schema.String,
        machine: Schema.optionalKey(Schema.String),
      }),
      /** A server Majordome hosts, rather than one the owner runs. */
      hosted: Schema.Boolean,
      hostedKind: Schema.NullOr(Schema.Literals(["paid", "invite"])),
      /** When this server last started, from its runtime record. */
      startedAt: When,
      /** The state folder: `majordome/server-move.json`, `majordome/peers.json` and the logs are in it. */
      home: Schema.String,
      baseDir: Schema.String,
    }),
  ),
  /** The projects that are notes folders. */
  notesFolders: Schema.NullOr(Schema.Array(NotesFolder)),
  /** `majordome/server-move.json`: a move of the notes to a server, and the last removal of one. */
  serverMove: Schema.NullOr(
    Schema.Struct({
      move: Schema.NullOr(
        Schema.Struct({
          projectId: Schema.String,
          notesFolder: Schema.String,
          startedAt: Schema.String,
          phase: Schema.String,
          location: Schema.String,
          /** The server existed already: one Majordome hosts, or with `own` the owner's own. */
          hosted: Schema.Boolean,
          own: Schema.Boolean,
          routinesOnServer: Schema.Boolean,
          server: Schema.Struct({
            name: When,
            url: When,
            label: When,
            environmentId: When,
          }),
          steps: Schema.Array(
            Schema.Struct({ id: Schema.String, state: Schema.String, problem: When }),
          ),
        }),
      ),
      removal: Schema.NullOr(
        Schema.Struct({
          at: Schema.String,
          did: Schema.Array(Schema.String),
          problems: Schema.Array(Schema.String),
          hosted: Schema.Boolean,
          own: Schema.Boolean,
        }),
      ),
    }),
  ),
  /**
   * `majordome/peers.json`, per notes folder: the other machine its notes are kept in step with.
   * A link recorded for a folder that is no longer a notes folder is listed with a null project.
   */
  keepInStep: Schema.NullOr(
    Schema.Array(
      Schema.Struct({
        projectId: Schema.NullOr(Schema.String),
        title: Schema.NullOr(Schema.String),
        path: Schema.String,
        summary: Schema.String,
        /** Set on the machine that holds the link and does the work. */
        link: Schema.NullOr(
          Schema.Struct({
            url: Schema.String,
            label: Schema.String,
            environmentId: Schema.String,
            sessionAt: Schema.String,
            lastInStepAt: When,
            problem: When,
            needsReconnect: Schema.Boolean,
            /** Exchanges missed in a row. */
            misses: Schema.Number,
          }),
        ),
        /** Set on the machine that answers: the one that last asked it for its notes. */
        heardFrom: Schema.NullOr(
          Schema.Struct({ label: Schema.String, environmentId: When, at: Schema.String }),
        ),
        /** A save, backup or exchange holds these notes' git lock right now. */
        syncRunning: Schema.Boolean,
      }),
    ),
  ),
  /** The devices and apps this server accepts now: its live sessions. */
  connectedClients: Schema.NullOr(
    Schema.Array(
      Schema.Struct({
        label: When,
        kind: Schema.String,
        os: When,
        browser: When,
        method: Schema.String,
        /** How it was let in: `one-time-token` for a pairing link, `mcp-client` for an agent… */
        subject: Schema.String,
        createdAt: Schema.String,
        expiresAt: Schema.String,
        lastSeenAt: When,
        connectedNow: Schema.Boolean,
      }),
    ),
  ),
  aiAccounts: Schema.NullOr(
    Schema.Array(
      Schema.Struct({
        instanceId: Schema.String,
        ai: Schema.String,
        enabled: Schema.Boolean,
        installed: Schema.Boolean,
        state: Schema.String,
        signIn: Schema.Literals(["signed in", "signed out", "unknown"]),
        message: When,
        checkedAt: Schema.String,
      }),
    ),
  ),
  /**
   * What the service that makes Majordome servers says about the hosted server this install
   * depends on: this one, or the one its notes moved to or are kept in step with.
   */
  hostedStanding: Schema.NullOr(
    Schema.Struct({
      address: Schema.String,
      because: Schema.Literals(["this server", "kept in step", "moved to"]),
      /** Stopped because its subscription ended. An address the service did not make reads false. */
      stopped: Schema.Boolean,
      deleteAt: When,
    }),
  ),
  /**
   * Failures the trace files recorded in the last day: once per request, under the outermost span
   * it reached, most frequent first with the newest always kept. What a screen may have swallowed.
   */
  recentFailures: Schema.NullOr(
    Schema.Struct({
      /** Where the day starts, and how far back the kept trace files actually reach. */
      windowFrom: Schema.String,
      coveredFrom: When,
      /** The files reach back to `windowFrom`; false when rotation already dropped part of the day. */
      complete: Schema.Boolean,
      failures: Schema.Array(
        Schema.Struct({
          name: Schema.String,
          message: Schema.String,
          count: Schema.Number,
          firstAt: Schema.String,
          lastAt: Schema.String,
          /** Inner spans the same error went through. */
          alsoIn: Schema.Array(Schema.String),
        }),
      ),
      /** Kinds of failure past the limit, left out. */
      leftOut: Schema.Number,
    }),
  ),
  /**
   * The backup and routines of one notes folder, as `get_majordome_status` reports them: the one
   * asked for, or the only one.
   */
  notesFolderStatus: Schema.NullOr(
    Schema.Struct({
      projectId: Schema.String,
      backup: MajordomeSettings.MajordomeStatus.fields.backup,
      routines: MajordomeSettings.MajordomeStatus.fields.routines,
    }),
  ),
  unreadable: Schema.Array(Schema.Struct({ part: Schema.String, reason: Schema.String })),
});
export type MajordomeState = typeof MajordomeState.Type;

export class MajordomeStateReport extends Context.Service<
  MajordomeStateReport,
  {
    /** Never fails: a part that cannot be read is null, with the reason in `unreadable`. */
    readonly report: (input: {
      /** The notes folder whose backup and routines are included. */
      readonly projectId?: string;
      /** The asking conversation's project: used when it is a notes folder, else the only one. */
      readonly conversationProjectId?: string;
    }) => Effect.Effect<MajordomeState>;
  }
>()("t3/majordome/MajordomeStateReport") {}

/** A part's reason in one short line. Decoding errors are not passed on: they quote the file. */
class Unreadable extends Schema.TaggedError<Unreadable>()("Unreadable", {
  reason: Schema.String,
}) {}

const isUnreadable = Schema.is(Unreadable);

function reasonOf(cause: Cause.Cause<unknown>): string {
  const error = Cause.squash(cause);
  if (isUnreadable(error)) return error.reason;
  const text = error instanceof Error ? error.message : "";
  const line = text.split("\n")[0]?.trim() ?? "";
  return line === "" ? "It could not be read." : line.slice(0, 200);
}

const SECRET_PARAMETER =
  /\b(access_token|refresh_token|token|code|state|secret|key|password)=([^\s&#"'<>]+)/gi;
const BEARER = /\bBearer\s+[^\s"'<>]+/gi;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

/**
 * Free text from errors and logs, made safe to pass on: credentials in addresses and headers,
 * email addresses, and the home folder, which names the owner, become placeholders.
 */
export function redactForReport(text: string, homeDirectory: string): string {
  const redacted = text
    .replace(SECRET_PARAMETER, "$1=<redacted>")
    .replace(BEARER, "Bearer <redacted>")
    .replace(EMAIL, "<email>");
  const home = homeDirectory.replace(/\/+$/u, "");
  return home.length > 1 ? redacted.split(home).join("~") : redacted;
}

type Part<A> = { readonly value: A | null; readonly reason: string | null };

/** ISO time, or null for a number no date can hold. */
const isoTime = (millis: number): string | null =>
  Option.match(DateTime.make(millis), { onNone: () => null, onSome: DateTime.formatIso });

const decodeMoveLedger = Schema.decodeUnknownEffect(
  Schema.fromJsonString(MajordomeServerMove.Ledger),
);
const decodePeerLedger = Schema.decodeUnknownEffect(
  Schema.fromJsonString(MajordomePeerSync.PeerLedger),
);

const make = Effect.gen(function* () {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const config = yield* ServerConfig.ServerConfig;
  const environment = yield* ServerEnvironment.ServerEnvironment;
  const projects = yield* ProjectStore.ProjectStoreV2;
  const auth = yield* EnvironmentAuth.EnvironmentAuth;
  const providers = yield* ProviderRegistry.ProviderRegistry;
  const settings = yield* MajordomeSettings.MajordomeSettings;
  const vaultLock = yield* VaultLock.VaultLock;
  const services = yield* Effect.context<FileSystem.FileSystem | HttpClient.HttpClient>();
  const homeDirectory = yield* HostProcess.HomeDirectory;
  const redact = (text: string) => redactForReport(text, homeDirectory);
  const redactOrNull = (text: string | null | undefined) =>
    text === null || text === undefined ? null : redact(text);

  const part = <A, E>(read: Effect.Effect<A | null, E>): Effect.Effect<Part<A>> =>
    read.pipe(
      Effect.map((value) => ({ value, reason: null })),
      Effect.catchCause((cause) =>
        Effect.succeed({ value: null, reason: redact(reasonOf(cause)) }),
      ),
    );

  /** A file in the state folder; null when it is not there. */
  const readStateFile = (name: string) =>
    fileSystem.readFileString(path.join(config.stateDir, "majordome", name)).pipe(
      Effect.map((text): string | null => text),
      Effect.catchTags({
        PlatformError: (error) =>
          error.reason._tag === "NotFound"
            ? Effect.succeed(null)
            : Effect.fail(new Unreadable({ reason: `${name} could not be read.` })),
      }),
    );

  const readApp = Effect.gen(function* () {
    const descriptor = yield* environment.getDescriptor;
    const variables = yield* HostProcess.Environment;
    const runtime = yield* readPersistedServerRuntimeState(config.serverRuntimeStatePath).pipe(
      Effect.provide(services),
    );
    return {
      serverVersion: descriptor.serverVersion,
      environmentId: descriptor.environmentId,
      label: descriptor.label,
      platform: {
        os: descriptor.platform.os,
        arch: descriptor.platform.arch,
        ...(descriptor.platform.machine === undefined
          ? {}
          : { machine: descriptor.platform.machine }),
      },
      hosted: hostedServerName(variables) !== null,
      hostedKind: hostedServerKind(variables),
      startedAt: Option.match(runtime, { onNone: () => null, onSome: (state) => state.startedAt }),
      home: config.stateDir,
      baseDir: config.baseDir,
    };
  });

  const readNotesFolders = Effect.gen(function* () {
    const all = yield* projects.list();
    const folders = yield* Effect.filter(all, (project) =>
      fileSystem
        .exists(path.join(project.workspaceRoot, VAULT_CONFIG_DIRNAME))
        .pipe(Effect.orElseSucceed(() => false)),
    );
    return folders.map((project) => ({
      projectId: project.projectId,
      title: project.title,
      path: project.workspaceRoot,
      archived: project.archivedAt !== null,
    }));
  });

  const readServerMove = Effect.gen(function* () {
    const text = yield* readStateFile("server-move.json");
    if (text === null) return null;
    const ledger = yield* decodeMoveLedger(text).pipe(
      Effect.mapError(
        () =>
          new Unreadable({ reason: "server-move.json is not in the shape this version reads." }),
      ),
    );
    if (ledger.move === null && ledger.removal === null) return null;
    const move = ledger.move;
    const removal = ledger.removal;
    return {
      move:
        move === null
          ? null
          : {
              projectId: move.projectId,
              notesFolder: move.title,
              startedAt: move.startedAt,
              phase: move.phase,
              location: move.location,
              hosted: move.hosted === true,
              own: move.own === true,
              routinesOnServer: move.routinesOnServer,
              server: {
                name: move.serverName ?? null,
                url: move.url ?? null,
                label: move.serverLabel ?? null,
                environmentId: move.environmentId ?? null,
              },
              steps: move.steps.map((step) => ({
                id: step.id,
                state: step.state,
                problem: redactOrNull(step.problem),
              })),
            },
      removal:
        removal === null
          ? null
          : {
              at: removal.at,
              did: removal.did.map(redact),
              problems: removal.problems.map(redact),
              hosted: removal.hosted === true,
              own: removal.own === true,
            },
    };
  });

  const readPeers = Effect.gen(function* () {
    const text = yield* readStateFile("peers.json");
    if (text === null) return { vaults: {} };
    return yield* decodePeerLedger(text).pipe(
      Effect.mapError(
        () => new Unreadable({ reason: "peers.json is not in the shape this version reads." }),
      ),
    );
  });

  const keepInStepOf = (
    folders: ReadonlyArray<typeof NotesFolder.Type> | null,
    peers: typeof MajordomePeerSync.PeerLedger.Type,
    busy: ReadonlySet<string>,
  ) => {
    const known = folders ?? [];
    const roots = [
      ...known.map((folder) => folder.path),
      ...Object.keys(peers.vaults).filter((root) => !known.some((folder) => folder.path === root)),
    ];
    return roots.map((root) => {
      const folder = known.find((candidate) => candidate.path === root);
      const state = peers.vaults[root] ?? {};
      const link = state.link;
      const heard = state.heardFrom;
      const problem = redactOrNull(link?.problem);
      const summary =
        link !== undefined
          ? `This machine keeps these notes in step with ${link.label}.${problem === null ? "" : ` Problem: ${problem}`}`
          : heard !== undefined
            ? `${heard.label} keeps these notes in step with this machine; last heard from at ${heard.at}.`
            : folder === undefined
              ? "Recorded for a folder that is not a notes folder here."
              : "Not kept in step with another machine: no link is recorded.";
      return {
        projectId: folder?.projectId ?? null,
        title: folder?.title ?? null,
        path: root,
        summary,
        link:
          link === undefined
            ? null
            : {
                url: link.url,
                label: link.label,
                environmentId: link.environmentId,
                sessionAt: link.sessionAt,
                lastInStepAt: link.lastInStepAt ?? null,
                problem,
                needsReconnect: link.needsReconnect === true,
                misses: link.misses ?? 0,
              },
        heardFrom:
          heard === undefined
            ? null
            : { label: heard.label, environmentId: heard.environmentId ?? null, at: heard.at },
        syncRunning: busy.has(root),
      };
    });
  };

  const readClients = Effect.gen(function* () {
    const sessions = yield* auth.listSessions();
    return sessions.map((session) => ({
      label: session.client.label ?? null,
      kind: session.client.deviceType,
      os: session.client.os ?? null,
      browser: session.client.browser ?? null,
      method: session.method,
      subject: session.subject,
      createdAt: DateTime.formatIso(session.issuedAt),
      expiresAt: DateTime.formatIso(session.expiresAt),
      lastSeenAt:
        session.lastConnectedAt === null ? null : DateTime.formatIso(session.lastConnectedAt),
      connectedNow: session.connected,
    }));
  });

  const readAiAccounts = Effect.map(providers.getProviders, (list) =>
    list.map((provider) => ({
      instanceId: provider.instanceId,
      ai: majordomeAiProviderName(provider, provider.displayName ?? provider.driver),
      enabled: provider.enabled,
      installed: provider.installed,
      state: provider.status,
      signIn:
        provider.auth.status === "authenticated"
          ? ("signed in" as const)
          : provider.auth.status === "unauthenticated"
            ? ("signed out" as const)
            : ("unknown" as const),
      message: redactOrNull(provider.message ?? provider.unavailableReason),
      checkedAt: provider.checkedAt,
    })),
  );

  /** The one hosted server worth asking about, or null when none applies. */
  const hostedAddressOf = (input: {
    readonly hosted: boolean;
    readonly publicUrl: string | undefined;
    readonly keepInStep: ReadonlyArray<{
      readonly link: { readonly url: string; readonly label: string } | null;
    }> | null;
    readonly move: {
      readonly hosted: boolean;
      readonly own: boolean;
      readonly url: string | null;
    } | null;
  }) => {
    if (input.hosted) {
      return input.publicUrl === undefined
        ? ({ because: "this server", address: null } as const)
        : ({ because: "this server", address: input.publicUrl } as const);
    }
    const linked = input.keepInStep?.find(
      (entry) => entry.link?.label === HOSTED_SERVER_NAME,
    )?.link;
    if (linked !== undefined && linked !== null) {
      return { because: "kept in step", address: linked.url } as const;
    }
    if (input.move !== null && input.move.hosted && !input.move.own && input.move.url !== null) {
      return { because: "moved to", address: input.move.url } as const;
    }
    return null;
  };

  const readFailures = (now: number) =>
    recentTraceFailures({
      traceFilePath: config.serverTracePath,
      maxFiles: config.traceMaxFiles,
      now,
      windowMs: Duration.toMillis(FAILURE_WINDOW),
      limit: FAILURE_LIMIT,
    }).pipe(
      Effect.provide(services),
      Effect.map((scan) => ({
        windowFrom: scan.windowFrom,
        coveredFrom: scan.coveredFrom,
        complete: scan.complete,
        failures: scan.failures.map((failure) => ({
          ...failure,
          message: redact(failure.message),
        })),
        leftOut: scan.leftOut,
      })),
    );

  const readStanding = Effect.fn("MajordomeStateReport.readStanding")(function* (asked: {
    readonly because: NonNullable<MajordomeState["hostedStanding"]>["because"];
    readonly address: string;
  }) {
    const standing = yield* readHostedStanding(yield* addressServiceUrl, asked.address).pipe(
      Effect.provide(services),
    );
    if (Option.isNone(standing)) {
      return yield* new Unreadable({
        reason: `The service that makes Majordome servers could not be reached, or could not say about ${asked.address}.`,
      });
    }
    return {
      address: asked.address,
      because: asked.because,
      stopped: standing.value.stopped,
      deleteAt: standing.value.deleteAt === null ? null : isoTime(standing.value.deleteAt),
    };
  });

  const report: MajordomeStateReport["Service"]["report"] = Effect.fn(
    "MajordomeStateReport.report",
  )(function* (input) {
    const now = yield* Clock.currentTimeMillis;
    const [app, folders, serverMove, peers, busy, clients, aiAccounts, failures] =
      yield* Effect.all(
        [
          part(readApp),
          part(readNotesFolders),
          part(readServerMove),
          part(readPeers),
          vaultLock.activeKeys.pipe(Effect.map((keys) => new Set(keys))),
          part(readClients),
          part(readAiAccounts),
          part(readFailures(now)),
        ],
        { concurrency: "unbounded" },
      );

    const keepInStep: Part<ReturnType<typeof keepInStepOf>> =
      peers.value === null
        ? { value: null, reason: peers.reason }
        : { value: keepInStepOf(folders.value, peers.value, busy), reason: null };

    const asked =
      app.value === null
        ? null
        : hostedAddressOf({
            hosted: app.value.hosted,
            publicUrl: yield* readPublicUrl,
            keepInStep: keepInStep.value,
            move:
              serverMove.value?.move === undefined || serverMove.value.move === null
                ? null
                : {
                    hosted: serverMove.value.move.hosted,
                    own: serverMove.value.move.own,
                    url: serverMove.value.move.server.url,
                  },
          });
    const hostedStanding: Part<NonNullable<MajordomeState["hostedStanding"]>> =
      asked === null
        ? { value: null, reason: null }
        : asked.address === null
          ? {
              value: null,
              reason: "This server is hosted but has no public address set, so it was not asked.",
            }
          : yield* part(readStanding({ because: asked.because, address: asked.address }));

    const liveFolders = (folders.value ?? []).filter((folder) => !folder.archived);
    const onlyFolder = liveFolders.length === 1 ? (liveFolders[0] ?? null) : null;
    const statusFolder =
      input.projectId !== undefined
        ? (folders.value?.find((folder) => folder.projectId === input.projectId) ?? null)
        : (folders.value?.find((folder) => folder.projectId === input.conversationProjectId) ??
          onlyFolder);
    const health: Part<
      Effect.Success<
        ReturnType<MajordomeSettings.MajordomeSettings["Service"]["notesFolderHealth"]>
      >
    > =
      statusFolder === null
        ? {
            value: null,
            reason:
              input.projectId === undefined || folders.value === null
                ? null
                : `${input.projectId} is not a notes folder on this server.`,
          }
        : yield* part(settings.notesFolderHealth({ projectId: statusFolder.projectId }));
    const notesFolderStatus: Part<NonNullable<MajordomeState["notesFolderStatus"]>> =
      statusFolder === null || health.value === null
        ? { value: null, reason: health.reason }
        : {
            value: {
              projectId: statusFolder.projectId,
              backup: health.value.backup,
              routines: health.value.routines,
            },
            reason: null,
          };

    const parts = {
      app,
      notesFolders: folders,
      serverMove,
      keepInStep,
      connectedClients: clients,
      aiAccounts,
      hostedStanding,
      recentFailures: failures,
      notesFolderStatus,
    };
    return {
      checkedAt: isoTime(now) ?? "1970-01-01T00:00:00.000Z",
      app: app.value,
      notesFolders: folders.value,
      serverMove: serverMove.value,
      keepInStep: keepInStep.value,
      connectedClients: clients.value,
      aiAccounts: aiAccounts.value,
      hostedStanding: hostedStanding.value,
      recentFailures: failures.value,
      notesFolderStatus: notesFolderStatus.value,
      unreadable: [
        ...Object.entries(parts).flatMap(([name, { reason }]) =>
          reason === null ? [] : [{ part: name, reason }],
        ),
        ...(health.value?.unreadable ?? []).map((entry) => ({
          part: `notesFolderStatus.${entry.part}`,
          reason: redact(entry.reason),
        })),
      ],
    };
  });

  return MajordomeStateReport.of({ report });
});

export const layer = Layer.effect(MajordomeStateReport, make);
