/**
 * "Back up my brain": every 5 minutes, per vault, save the owner's edits, get in step with the
 * owner's other machine, sync with the remote, and nightly write an encrypted copy to the chosen
 * folder. Every git write takes the shared vault lock.
 * Settings stay in this server's state dir; secrets in the Keychain or secret store, never the vault.
 */

// @effect-diagnostics-next-line nodeBuiltinImport:off -- A synchronous digest names the Keychain item.
import * as NodeCrypto from "node:crypto";

import {
  type MajordomeBackupChange,
  type MajordomeBackupInput,
  type MajordomeBackUpNowInput,
  MajordomeBackupPause,
  MajordomeGoogleDriveProblem,
  type MajordomeGoogleDriveConnectPrompt,
  type MajordomeBackupStatus,
  type MajordomeConfigureBackupInput,
  type MajordomeGitHubConnectPrompt,
  type MajordomeLinkPeerInput,
  MajordomeVaultError,
  majordomeVaultSlug,
} from "@t3tools/contracts";
import * as HostProcess from "@t3tools/shared/HostProcess";
import * as Clock from "effect/Clock";
import * as Context from "effect/Context";
import * as DateTime from "effect/DateTime";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Ref from "effect/Ref";
import * as Schedule from "effect/Schedule";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import * as Semaphore from "effect/Semaphore";
import { HttpClient } from "effect/http";

import * as ServerSecretStore from "../auth/ServerSecretStore.ts";
import * as ServerConfig from "../config.ts";
import * as ServerEnvironment from "../environment/ServerEnvironment.ts";
import * as ProjectStore from "../orchestration-v2/ProjectStore.ts";
import * as ProcessRunner from "../processRunner.ts";
import { forkParked } from "../serverActivation.ts";
import * as GitVcsDriver from "../vcs/GitVcsDriver.ts";
import * as BackupPassphraseStore from "./BackupPassphraseStore.ts";
import {
  createBackupRepo,
  githubTokenRejected,
  isGitHubSignInFailure,
  DEFAULT_GITHUB_CLIENT_ID,
  GITHUB_CLIENT_ID_VARIABLE,
  githubCredentialEnv,
  pollDeviceToken,
  requestDeviceCode,
} from "./githubBackup.ts";
import * as GoogleDriveAuth from "./GoogleDriveAuth.ts";
import * as MajordomePeerSync from "./MajordomePeerSync.ts";
import {
  findOrCreateDriveFolder,
  type GoogleDriveError,
  pruneDriveBackups,
  uploadDriveFile,
} from "./googleDriveApi.ts";
import * as VaultActiveRuns from "./VaultActiveRuns.ts";
import { refreshStarterFiles } from "./starterNotes.ts";
import { autosaveVault, listLines } from "./vaultAutosave.ts";
import { VAULT_CONFIG_DIRNAME } from "./vaultConfig.ts";
import { localIsoDate } from "./vaultContext.ts";
import {
  backupFilePattern,
  createVaultBundle,
  encryptFile,
  findCloudFolders,
  folderBackupFileName,
  FOLDER_BACKUP_KEEP,
  storeFolderBackup,
  validateBackupFolder,
} from "./vaultFolderBackup.ts";
import { makeVaultBrainIds } from "./vaultBrainId.ts";
import * as VaultLock from "./VaultLock.ts";
import { findGitleaks } from "./vaultSecretScan.ts";
import {
  countUnsent,
  remoteHost,
  remoteWebUrl,
  resolveVaultRemote,
  backgroundSshCommand,
  githubHttpsUrl,
  gitRemoteTransport,
  syncVault,
  type VaultRemote,
  VERSION_COPY_PATHSPEC,
  versionCopyOf,
} from "./vaultSync.ts";

const SAVE_INTERVAL = "5 minutes";
export const GITHUB_TOKEN_SECRET = "majordome-github-token";
/**
 * What to do with the saved GitHub sign-in after a backup was turned away. One refusal can be
 * GitHub having a bad moment, so the sign-in is kept and the refusal remembered; it is forgotten,
 * and the page asks for a new one, only when the next round is refused too.
 */
export function afterSignInRefusal(
  refusedByGitHub: boolean,
  refusedBefore: boolean,
): "keep" | "remember" | "forget" {
  if (!refusedByGitHub) return "keep";
  return refusedBefore ? "forget" : "remember";
}

const GITHUB_SIGN_IN_NEEDED =
  "GitHub no longer accepts the sign-in saved here. Sign in to GitHub again, under GitHub below.";
const GITHUB_SIGN_IN_MISSING = "Sign in to GitHub, under GitHub below, to send your notes there.";
// Nightly: the first save cycle of a new day from this hour on.
const NIGHTLY_FROM_HOUR = 2;
const MIN_PASSPHRASE_LENGTH = 8;

const VaultBackupState = Schema.Struct({
  syncing: Schema.optional(Schema.Boolean),
  /** The remote Majordome added when it connected GitHub. */
  remoteName: Schema.optional(Schema.String),
  folder: Schema.optional(Schema.Struct({ path: Schema.String, keep: Schema.Number })),
  lastSavedAt: Schema.optional(Schema.String),
  saveError: Schema.optional(Schema.String),
  savePause: Schema.optional(MajordomeBackupPause),
  lastSyncedAt: Schema.optional(Schema.String),
  syncError: Schema.optional(Schema.String),
  /** When GitHub first refused the saved sign-in; a second refusal on a later round forgets it. */
  signInRefusedAt: Schema.optional(Schema.String),
  syncPause: Schema.optional(MajordomeBackupPause),
  /** What stopped the exchange with the owner's other machine. */
  peerPause: Schema.optional(MajordomeBackupPause),
  lastFolderBackupAt: Schema.optional(Schema.String),
  lastFolderFile: Schema.optional(Schema.String),
  folderError: Schema.optional(Schema.String),
  /** Present while this vault is copied to Google Drive; remembers the backups folder. */
  drive: Schema.optional(Schema.Struct({ folderId: Schema.optional(Schema.String) })),
  lastDriveBackupAt: Schema.optional(Schema.String),
  lastDriveFile: Schema.optional(Schema.String),
  driveError: Schema.optional(Schema.String),
  driveProblem: Schema.optional(MajordomeGoogleDriveProblem),
});
type VaultBackupState = typeof VaultBackupState.Type;
type Mutable<T> = { -readonly [K in keyof T]?: T[K] | undefined };

const BackupLedger = Schema.Struct({ vaults: Schema.Record(Schema.String, VaultBackupState) });
type BackupLedger = typeof BackupLedger.Type;
const BackupLedgerJson = Schema.fromJsonString(BackupLedger);
const decodeLedger = Schema.decodeUnknownOption(BackupLedgerJson);
const encodeLedger = Schema.encodeSync(BackupLedgerJson);

/** The passphrase's name in the Keychain: the vault's folder, hashed. */
export const passphraseKey = (vaultRoot: string) =>
  NodeCrypto.createHash("sha256").update(vaultRoot).digest("hex").slice(0, 24);

const isoTime = (millis: number) => DateTime.formatIso(DateTime.makeUnsafe(millis));
const localHour = (millis: number) =>
  DateTime.toParts(DateTime.makeZonedUnsafe(millis, { timeZone: DateTime.zoneMakeLocal() })).hour;

/** Due once per day, from the small hours on, so a laptop asleep at night backs up when it wakes. */
export function folderBackupDue(lastBackupAt: string | undefined, now: number): boolean {
  if (lastBackupAt === undefined) return true;
  const last = Date.parse(lastBackupAt);
  if (Number.isNaN(last)) return true;
  return localIsoDate(last) !== localIsoDate(now) && localHour(now) >= NIGHTLY_FROM_HOUR;
}

export class MajordomeBackup extends Context.Service<
  MajordomeBackup,
  {
    readonly start: () => Effect.Effect<void, never, Scope.Scope>;
    readonly getStatus: (
      input: MajordomeBackupInput,
    ) => Effect.Effect<MajordomeBackupStatus, MajordomeVaultError>;
    readonly backUpNow: (
      input: MajordomeBackUpNowInput,
    ) => Effect.Effect<MajordomeBackupStatus, MajordomeVaultError>;
    readonly configure: (
      input: MajordomeConfigureBackupInput,
    ) => Effect.Effect<MajordomeBackupStatus, MajordomeVaultError>;
    /** Keeps this vault in step with the same vault on another of the owner's machines. */
    readonly linkPeer: (
      input: MajordomeLinkPeerInput,
    ) => Effect.Effect<MajordomeBackupStatus, MajordomeVaultError>;
    readonly unlinkPeer: (
      input: MajordomeBackupInput,
    ) => Effect.Effect<MajordomeBackupStatus, MajordomeVaultError>;
    readonly connectGitHubStart: (
      input: MajordomeBackupInput,
    ) => Effect.Effect<MajordomeGitHubConnectPrompt, MajordomeVaultError>;
    readonly connectGitHubWait: (
      input: MajordomeBackupInput,
    ) => Effect.Effect<MajordomeBackupStatus, MajordomeVaultError>;
    readonly connectGitHubCancel: (input: MajordomeBackupInput) => Effect.Effect<void>;
    readonly connectGoogleDriveStart: (
      input: MajordomeBackupInput,
    ) => Effect.Effect<MajordomeGoogleDriveConnectPrompt, MajordomeVaultError>;
    readonly connectGoogleDriveWait: (
      input: MajordomeBackupInput,
    ) => Effect.Effect<MajordomeBackupStatus, MajordomeVaultError>;
    readonly connectGoogleDriveCancel: (input: MajordomeBackupInput) => Effect.Effect<void>;
    /** One save, sync and (when due or forced) encrypted folder and Drive copy of one vault. */
    readonly runCycle: (
      vaultRoot: string,
      options?: {
        readonly forceCopies?: boolean;
        /** Stop after the exchange with the owner's other machine. */
        readonly peerOnly?: boolean;
      },
    ) => Effect.Effect<void>;
  }
>()("t3/majordome/MajordomeBackup") {}

interface PendingConnect {
  readonly deferred: Deferred.Deferred<MajordomeBackupStatus, MajordomeVaultError>;
  readonly fiber: Fiber.Fiber<unknown, unknown>;
}

const vaultError = (message: string, cause?: unknown) =>
  new MajordomeVaultError({ message, ...(cause === undefined ? {} : { cause }) });

const errorMessage = (cause: unknown, fallback: string) =>
  typeof cause === "object" &&
  cause !== null &&
  "message" in cause &&
  typeof cause.message === "string"
    ? cause.message
    : fallback;

export const make = Effect.fn("MajordomeBackup.make")(function* (options?: {
  /** Only tests lower it, to keep encryption fast. */
  readonly scryptWorkFactor?: number;
}) {
  const projects = yield* ProjectStore.ProjectStoreV2;
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const config = yield* ServerConfig.ServerConfig;
  const secrets = yield* ServerSecretStore.ServerSecretStore;
  const passphrases = yield* BackupPassphraseStore.BackupPassphraseStore;
  const vaultLock = yield* VaultLock.VaultLock;
  const activeRuns = yield* VaultActiveRuns.VaultActiveRuns;
  const googleAuth = yield* GoogleDriveAuth.GoogleDriveAuth;
  const peers = yield* MajordomePeerSync.MajordomePeerSync;
  const services = yield* Effect.context<
    | FileSystem.FileSystem
    | Path.Path
    | GitVcsDriver.GitVcsDriver
    | ProcessRunner.ProcessRunner
    | HttpClient.HttpClient
  >();
  const git = yield* GitVcsDriver.GitVcsDriver;
  const homeDirectory = yield* HostProcess.HomeDirectory;
  // The name its owner knows this machine by; a container's host name says nothing.
  const machineName = (yield* (yield* ServerEnvironment.ServerEnvironment).getDescriptor).label;
  const hasSshKeyFile = Effect.forEach(["id_ed25519", "id_ecdsa", "id_rsa"], (name) =>
    fileSystem
      .exists(path.join(homeDirectory, ".ssh", name))
      .pipe(Effect.orElseSucceed(() => false)),
  ).pipe(Effect.map((found) => found.some(Boolean)));
  const hostEnvironment = yield* HostProcess.Environment;
  /** False on a machine that was never set up for SSH, such as a hosted server. */
  const canUseSsh = Effect.gen(function* () {
    if (yield* hasSshKeyFile) return true;
    if ((hostEnvironment.SSH_AUTH_SOCK ?? "") !== "") return true;
    return yield* fileSystem
      .exists(path.join(homeDirectory, ".ssh", "config"))
      .pipe(Effect.orElseSucceed(() => false));
  });
  const clientId = hostEnvironment[GITHUB_CLIENT_ID_VARIABLE]?.trim() || DEFAULT_GITHUB_CLIENT_ID;
  const layerScope = yield* Effect.scope;
  const ledgerPath = path.join(config.stateDir, "majordome", "backup.json");
  const cycleLock = yield* Semaphore.make(1);
  const ledgerLock = yield* Semaphore.make(1);
  const pending = yield* Ref.make<ReadonlyMap<string, PendingConnect>>(new Map());
  // Built-in skills only change with a new version, so each vault is checked once per start.
  const refreshed = yield* Ref.make<ReadonlySet<string>>(new Set());

  const initial = Option.getOrElse(
    decodeLedger(yield* fileSystem.readFileString(ledgerPath).pipe(Effect.orElseSucceed(() => ""))),
    (): BackupLedger => ({ vaults: {} }),
  );
  const ledger = yield* Ref.make<BackupLedger>(initial);
  const brainIdOf = makeVaultBrainIds();

  const nowIso = Effect.map(Clock.currentTimeMillis, isoTime);

  const readState = (vaultRoot: string) =>
    Effect.map(Ref.get(ledger), (current): VaultBackupState => current.vaults[vaultRoot] ?? {});

  /** Merges `patch` into the vault's state; an `undefined` value removes that field. */
  const updateState = (vaultRoot: string, patch: Mutable<VaultBackupState>) =>
    ledgerLock.withPermits(1)(
      Effect.gen(function* () {
        const next = yield* Ref.updateAndGet(ledger, (current) => {
          const merged: Record<string, unknown> = { ...current.vaults[vaultRoot], ...patch };
          for (const key of Object.keys(merged)) if (merged[key] === undefined) delete merged[key];
          return { vaults: { ...current.vaults, [vaultRoot]: merged as VaultBackupState } };
        });
        const temp = `${ledgerPath}.tmp`;
        yield* fileSystem.makeDirectory(path.dirname(ledgerPath), { recursive: true });
        yield* fileSystem.writeFileString(temp, encodeLedger(next));
        yield* fileSystem.rename(temp, ledgerPath);
      }).pipe(
        Effect.catchCause((cause) =>
          Effect.logWarning("Majordome could not record its backup progress.", { cause }),
        ),
      ),
    );

  const pause = Effect.fn("MajordomeBackup.pause")(function* (
    previous: MajordomeBackupPause | undefined,
    reason: MajordomeBackupPause["reason"],
    files: ReadonlyArray<string>,
  ) {
    return {
      reason,
      files: [...files],
      since: previous?.reason === reason ? previous.since : yield* nowIso,
    };
  });

  const githubToken = secrets.get(GITHUB_TOKEN_SECRET).pipe(
    Effect.map(Option.map((bytes) => new TextDecoder().decode(bytes))),
    Effect.orElseSucceed(() => Option.none<string>()),
  );

  const isVaultFolder = (root: string) =>
    fileSystem
      .exists(path.join(root, VAULT_CONFIG_DIRNAME))
      .pipe(Effect.orElseSucceed(() => false));

  const vaultRootOf = Effect.fn("MajordomeBackup.vaultRootOf")(function* (
    projectId: MajordomeBackupInput["projectId"],
  ) {
    const project = Option.getOrUndefined(
      yield* projects.get(projectId).pipe(Effect.orElseSucceed(() => Option.none())),
    );
    if (project === undefined) return undefined;
    return (yield* isVaultFolder(project.workspaceRoot)) ? project.workspaceRoot : undefined;
  });

  const requireVault = (projectId: MajordomeBackupInput["projectId"]) =>
    vaultRootOf(projectId).pipe(
      Effect.filterOrFail(
        (root): root is string => root !== undefined,
        () => vaultError("That project is not a vault."),
      ),
    );

  const save = Effect.fn("MajordomeBackup.save")(function* (
    vaultRoot: string,
    gitleaks: string | null,
  ) {
    if (yield* activeRuns.isBusy(vaultRoot)) return;
    if (!(yield* Ref.get(refreshed)).has(vaultRoot)) {
      yield* Ref.update(refreshed, (roots) => new Set(roots).add(vaultRoot));
      yield* vaultLock
        .withLock(vaultRoot, refreshStarterFiles(vaultRoot).pipe(Effect.provide(services)))
        .pipe(
          Effect.catchCause((cause) =>
            Effect.logWarning("Majordome could not update a vault's built-in skills.", {
              vaultRoot,
              cause,
            }),
          ),
        );
    }
    const state = yield* readState(vaultRoot);
    const result = yield* vaultLock
      .withLock(
        vaultRoot,
        autosaveVault({ cwd: vaultRoot, gitleaks }).pipe(Effect.provide(services)),
      )
      .pipe(Effect.result);
    if (result._tag === "Failure") {
      yield* Effect.logWarning("Majordome could not save the owner's edits.", {
        vaultRoot,
        cause: result.failure,
      });
      return yield* updateState(vaultRoot, {
        saveError: "Your latest edits could not be saved. Majordome tries again in a few minutes.",
      });
    }
    const outcome = result.success;
    switch (outcome.status) {
      case "saved":
        return yield* updateState(vaultRoot, {
          lastSavedAt: yield* nowIso,
          saveError: undefined,
          savePause: undefined,
        });
      case "nothing":
        return yield* updateState(vaultRoot, { saveError: undefined, savePause: undefined });
      case "secret":
        return yield* updateState(vaultRoot, {
          savePause: yield* pause(state.savePause, "secret", outcome.files),
          saveError: undefined,
        });
      case "unfinished-merge":
        return yield* updateState(vaultRoot, {
          savePause: yield* pause(state.savePause, "unfinished-merge", []),
        });
      case "scan-failed":
        return yield* updateState(vaultRoot, {
          saveError:
            "The check for passwords in your notes did not finish, so your edits were not saved this time. Majordome tries again in a few minutes.",
        });
    }
  });

  /** The remote this vault is backed up to, unless the owner turned that off. */
  const syncingRemote = Effect.fn("MajordomeBackup.syncingRemote")(function* (vaultRoot: string) {
    const state = yield* readState(vaultRoot);
    if (state.syncing === false) return null;
    return yield* resolveVaultRemote({
      cwd: vaultRoot,
      preferred: state.remoteName ?? null,
    }).pipe(
      Effect.provide(services),
      Effect.orElseSucceed(() => null),
    );
  });

  /**
   * Notes moved from a computer keep its `git@github.com:` address, which a machine with no SSH
   * key can never use. Here the address becomes the HTTPS one, so the GitHub sign-in sends them.
   */
  const reachableRemote = Effect.fn("MajordomeBackup.reachableRemote")(function* (
    vaultRoot: string,
    remote: VaultRemote,
  ) {
    const url = githubHttpsUrl(remote.url);
    if (url === null || (yield* canUseSsh)) return remote;
    const changed = yield* vaultLock
      .withLock(
        vaultRoot,
        git.execute({
          operation: "majordome.githubRemote",
          cwd: vaultRoot,
          args: ["remote", "set-url", remote.name, url],
          writesSharedConfig: true,
        }),
      )
      .pipe(Effect.isSuccess);
    return changed ? { ...remote, url } : remote;
  });

  /**
   * The exchange with the owner's other machine. It runs before the backup, so what goes to the
   * backup is what both machines agreed on, and it stands on its own: neither stops the other.
   */
  const syncPeer = Effect.fn("MajordomeBackup.syncPeer")(function* (
    vaultRoot: string,
    gitleaks: string | null,
  ) {
    const remote = yield* syncingRemote(vaultRoot);
    const outcome = yield* peers.sync({
      vaultRoot,
      gitleaks,
      published: remote === null ? null : `refs/remotes/${remote.name}/${remote.remoteBranch}`,
    });
    const state = yield* readState(vaultRoot);
    switch (outcome?.status) {
      case "conflict":
        return yield* updateState(vaultRoot, {
          peerPause: yield* pause(state.peerPause, "conflict", outcome.files),
        });
      case "secret":
        return yield* updateState(vaultRoot, {
          peerPause: yield* pause(state.peerPause, "secret-not-sent", outcome.files),
        });
      case "skipped":
        return;
      default:
        if (state.peerPause !== undefined) yield* updateState(vaultRoot, { peerPause: undefined });
    }
  });

  const sync = Effect.fn("MajordomeBackup.sync")(function* (
    vaultRoot: string,
    gitleaks: string | null,
  ) {
    const state = yield* readState(vaultRoot);
    const found = yield* syncingRemote(vaultRoot);
    if (found === null) return;
    const remote = yield* reachableRemote(vaultRoot, found);
    const token = yield* githubToken;
    // Just moved off SSH with no sign-in yet: say what is needed instead of git's own failure.
    if (remote.url !== found.url && Option.isNone(token)) {
      return yield* updateState(vaultRoot, { syncError: GITHUB_SIGN_IN_MISSING });
    }
    const credentialEnv =
      Option.isSome(token) && remote.url.startsWith("https://github.com/")
        ? githubCredentialEnv(token.value)
        : undefined;
    // Only the steps that change the vault hold its lock; a slow network never blocks other work.
    const result = yield* syncVault({
      cwd: vaultRoot,
      transport: yield* gitRemoteTransport({
        cwd: vaultRoot,
        remote,
        sshCommand: backgroundSshCommand({ hasKeyFile: yield* hasSshKeyFile }),
        ...(credentialEnv === undefined ? {} : { credentialEnv }),
      }).pipe(Effect.provide(services)),
      gitleaks,
      local: (effect) => vaultLock.withLock(vaultRoot, effect),
      machineName,
      today: DateTime.formatIsoDate(
        DateTime.makeZonedUnsafe(yield* Clock.currentTimeMillis, {
          timeZone: DateTime.zoneMakeLocal(),
        }),
      ),
    }).pipe(Effect.provide(services), Effect.result);
    if (result._tag === "Failure") {
      yield* Effect.logWarning("Majordome could not sync a vault.", {
        vaultRoot,
        cause: result.failure,
      });
      return yield* updateState(vaultRoot, {
        syncError: "Sending your notes stopped with an error.",
      });
    }
    const outcome = result.success;
    switch (outcome.status) {
      case "synced":
        return yield* updateState(vaultRoot, {
          lastSyncedAt: yield* nowIso,
          syncError: undefined,
          signInRefusedAt: undefined,
          syncPause: undefined,
        });
      case "skipped":
      case "moved":
        return;
      case "conflict":
        return yield* updateState(vaultRoot, {
          syncPause: yield* pause(state.syncPause, "conflict", outcome.files),
        });
      case "secret":
        return yield* updateState(vaultRoot, {
          syncPause: yield* pause(state.syncPause, "secret-not-sent", outcome.files),
        });
      case "failed": {
        if (
          remote.url.startsWith("https://github.com/") &&
          isGitHubSignInFailure(outcome.message)
        ) {
          const refused =
            Option.isSome(token) &&
            (yield* githubTokenRejected(token.value).pipe(Effect.provide(services)));
          // Kept in the log: the reason a backup stopped is otherwise gone by the time it is asked.
          yield* Effect.logWarning("GitHub turned a vault's backup away over its sign-in.", {
            vaultRoot,
            hasSignIn: Option.isSome(token),
            refusedByGitHub: refused,
            refusedBefore: state.signInRefusedAt ?? null,
            git: outcome.message,
          });
          const next = afterSignInRefusal(refused, state.signInRefusedAt !== undefined);
          if (next === "forget") yield* secrets.remove(GITHUB_TOKEN_SECRET).pipe(Effect.ignore);
          return yield* updateState(vaultRoot, {
            syncError: Option.isSome(token) ? GITHUB_SIGN_IN_NEEDED : GITHUB_SIGN_IN_MISSING,
            signInRefusedAt: next === "remember" ? yield* nowIso : undefined,
          });
        }
        return yield* updateState(vaultRoot, { syncError: outcome.message });
      }
    }
  });

  /** Drive calls with a current token; one refused token is renewed and the call tried again. */
  const withDriveToken = <A>(
    call: (
      token: string,
    ) => Effect.Effect<A, GoogleDriveError, HttpClient.HttpClient | FileSystem.FileSystem>,
  ) =>
    googleAuth.accessToken().pipe(
      Effect.flatMap((token) => call(token).pipe(Effect.provide(services))),
      Effect.catchIf(
        (error) => error.reason === "signed-out",
        () =>
          googleAuth.invalidate().pipe(
            Effect.andThen(googleAuth.accessToken()),
            Effect.flatMap((token) => call(token).pipe(Effect.provide(services))),
          ),
      ),
    );

  const copyToDrive = Effect.fn("MajordomeBackup.copyToDrive")(function* (input: {
    readonly knownFolderId: string | null;
    readonly encryptedPath: string;
    readonly slug: string;
    readonly date: string;
  }) {
    const folderId = yield* withDriveToken((accessToken) =>
      findOrCreateDriveFolder({ accessToken, knownId: input.knownFolderId }),
    );
    const size = Number((yield* fileSystem.stat(input.encryptedPath)).size);
    const name = folderBackupFileName(input.slug, input.date);
    const fileId = yield* withDriveToken((accessToken) =>
      uploadDriveFile({ accessToken, folderId, name, path: input.encryptedPath, size }),
    );
    yield* withDriveToken((accessToken) =>
      pruneDriveBackups({
        accessToken,
        folderId,
        fileNamePattern: backupFilePattern(input.slug),
        keepId: fileId,
        keep: FOLDER_BACKUP_KEEP,
      }),
    );
    return { folderId, name };
  });

  /** The nightly encrypted copies: one bundle, encrypted once, to the folder and to Drive. */
  const encryptedCopies = Effect.fn("MajordomeBackup.encryptedCopies")(function* (
    vaultRoot: string,
    force: boolean,
  ) {
    const state = yield* readState(vaultRoot);
    const now = yield* Clock.currentTimeMillis;
    const folder =
      state.folder !== undefined && (force || folderBackupDue(state.lastFolderBackupAt, now))
        ? state.folder
        : undefined;
    const drive =
      state.drive !== undefined && (force || folderBackupDue(state.lastDriveBackupAt, now))
        ? state.drive
        : undefined;
    if (folder === undefined && drive === undefined) return;
    const slug = majordomeVaultSlug(path.basename(vaultRoot));
    const date = localIsoDate(now);
    yield* Effect.scoped(
      Effect.gen(function* () {
        const prepared = yield* Effect.gen(function* () {
          const passphrase = yield* passphrases.get(passphraseKey(vaultRoot));
          if (Option.isNone(passphrase)) {
            return yield* vaultError(
              "Majordome no longer has your backup passphrase on this computer. Type it again under “Change folder or passphrase”, or disconnect Google Drive and connect it again.",
            );
          }
          const temp = yield* fileSystem.makeTempDirectoryScoped({ prefix: "majordome-bundle-" });
          const bundlePath = path.join(temp, "vault.bundle");
          const encryptedPath = path.join(temp, "vault.age");
          yield* vaultLock.withLock(
            vaultRoot,
            createVaultBundle({ cwd: vaultRoot, bundlePath }).pipe(Effect.provide(services)),
          );
          yield* encryptFile({
            source: bundlePath,
            target: encryptedPath,
            passphrase: passphrase.value,
            ...(options?.scryptWorkFactor === undefined
              ? {}
              : { scryptWorkFactor: options.scryptWorkFactor }),
          });
          return encryptedPath;
        }).pipe(Effect.result);
        if (prepared._tag === "Failure") {
          const message = errorMessage(
            prepared.failure,
            "The encrypted copy could not be made. Majordome tries again in a few minutes.",
          );
          yield* Effect.logWarning("Majordome could not make a vault's encrypted copy.", {
            vaultRoot,
            cause: prepared.failure,
          });
          return yield* updateState(vaultRoot, {
            ...(folder === undefined ? {} : { folderError: message }),
            ...(drive === undefined
              ? {}
              : { driveError: message, driveProblem: "failed" as const }),
          });
        }
        const encryptedPath = prepared.success;

        if (folder !== undefined) {
          const stored = yield* storeFolderBackup({
            encryptedPath,
            folder: folder.path,
            slug,
            date,
            // Not the stored count: copies set up when it was 14 follow today's.
            keep: FOLDER_BACKUP_KEEP,
          }).pipe(Effect.provide(services), Effect.result);
          yield* stored._tag === "Failure"
            ? updateState(vaultRoot, { folderError: stored.failure.message })
            : updateState(vaultRoot, {
                lastFolderBackupAt: isoTime(now),
                lastFolderFile: path.basename(stored.success.file),
                folderError: undefined,
              });
        }

        if (drive !== undefined) {
          const uploaded = yield* copyToDrive({
            knownFolderId: drive.folderId ?? null,
            encryptedPath,
            slug,
            date,
          }).pipe(Effect.result);
          if (uploaded._tag === "Failure") {
            const failure = uploaded.failure;
            yield* Effect.logWarning("Majordome could not copy a vault to Google Drive.", {
              vaultRoot,
              reason: failure._tag === "GoogleDriveError" ? failure.reason : "file",
            });
            yield* updateState(vaultRoot, {
              driveError: failure.message,
              driveProblem:
                failure._tag === "GoogleDriveError" &&
                (failure.reason === "signed-out" ||
                  failure.reason === "access-removed" ||
                  failure.reason === "quota-full")
                  ? failure.reason
                  : "failed",
            });
          } else {
            yield* updateState(vaultRoot, {
              drive: { folderId: uploaded.success.folderId },
              lastDriveBackupAt: isoTime(now),
              lastDriveFile: uploaded.success.name,
              driveError: undefined,
              driveProblem: undefined,
            });
          }
        }
      }),
    );
  });

  const runCycle: MajordomeBackup["Service"]["runCycle"] = (vaultRoot, cycleOptions) =>
    cycleLock
      .withPermits(1)(
        Effect.gen(function* () {
          const gitleaks = yield* findGitleaks().pipe(
            Effect.provide(services),
            Effect.orElseSucceed(() => null),
          );
          yield* save(vaultRoot, gitleaks);
          yield* syncPeer(vaultRoot, gitleaks);
          if (cycleOptions?.peerOnly === true) return;
          yield* sync(vaultRoot, gitleaks);
          yield* encryptedCopies(vaultRoot, cycleOptions?.forceCopies === true);
        }),
      )
      .pipe(
        Effect.catchCause((cause) =>
          Effect.logWarning("Majordome's backup of a vault stopped with an error.", {
            vaultRoot,
            cause,
          }),
        ),
        Effect.withSpan("MajordomeBackup.runCycle"),
      );

  const runAll = Effect.gen(function* () {
    for (const project of yield* projects.list()) {
      if (yield* isVaultFolder(project.workspaceRoot)) yield* runCycle(project.workspaceRoot);
    }
  }).pipe(
    Effect.catchCause((cause) =>
      Effect.logWarning("Majordome could not list vaults to back up.", { cause }),
    ),
  );

  const start: MajordomeBackup["Service"]["start"] = Effect.fn("MajordomeBackup.start")(
    function* () {
      yield* activeRuns.start();
      yield* forkParked(runAll.pipe(Effect.repeat(Schedule.spaced(SAVE_INTERVAL))));
    },
  );

  const statusOf = Effect.fn("MajordomeBackup.statusOf")(function* (vaultRoot: string) {
    const state = yield* readState(vaultRoot);
    const remote = yield* resolveVaultRemote({
      cwd: vaultRoot,
      preferred: state.remoteName ?? null,
    }).pipe(
      Effect.provide(services),
      Effect.orElseSucceed(() => null),
    );
    const unsent =
      remote === null
        ? null
        : yield* countUnsent({ cwd: vaultRoot, remote }).pipe(
            Effect.provide(services),
            Effect.orElseSucceed(() => null),
          );
    const host = remote === null ? null : remoteHost(remote.url);
    const syncing = state.syncing !== false;
    const copies = yield* git
      .execute({
        operation: "majordome.versionCopies",
        cwd: vaultRoot,
        args: ["ls-files", "-z", "--", VERSION_COPY_PATHSPEC],
        allowNonZeroExit: true,
      })
      .pipe(
        Effect.map((result) => result.stdout.split("\0")),
        Effect.orElseSucceed((): ReadonlyArray<string> => []),
      );
    return {
      isVault: true,
      brainId: yield* brainIdOf(vaultRoot).pipe(Effect.provide(services)),
      lastSavedAt: state.lastSavedAt ?? null,
      saveError: state.saveError ?? null,
      paused: state.savePause ?? (syncing ? state.syncPause : undefined) ?? state.peerPause ?? null,
      otherVersions: copies.flatMap((copy) => {
        const note = versionCopyOf(copy);
        return note === null ? [] : [{ path: note, copy }];
      }),
      remote:
        remote === null
          ? null
          : {
              name: remote.name,
              host,
              isGitHub: host === "github.com",
              usesSignIn: remote.url.startsWith("https://github.com/"),
              webUrl: remoteWebUrl(remote.url),
              syncing,
              backedUp:
                syncing &&
                unsent === 0 &&
                state.syncPause === undefined &&
                state.syncError === undefined,
              lastSyncedAt: state.lastSyncedAt ?? null,
              lastError: syncing ? (state.syncError ?? null) : null,
            },
      peer: yield* peers.status(vaultRoot),
      folder:
        state.folder === undefined
          ? null
          : {
              path: state.folder.path,
              keep: FOLDER_BACKUP_KEEP,
              lastBackupAt: state.lastFolderBackupAt ?? null,
              lastFile: state.lastFolderFile ?? null,
              lastError: state.folderError ?? null,
            },
      folderSuggestions: yield* findCloudFolders(homeDirectory).pipe(Effect.provide(services)),
      drive:
        state.drive === undefined
          ? null
          : {
              lastBackupAt: state.lastDriveBackupAt ?? null,
              lastFile: state.lastDriveFile ?? null,
              lastError: state.driveError ?? null,
              problem: state.driveProblem ?? null,
            },
      hasPassphrase: Option.isSome(
        yield* passphrases
          .get(passphraseKey(vaultRoot))
          .pipe(Effect.orElseSucceed(() => Option.none<string>())),
      ),
      googleDrive: { available: googleAuth.available, signedIn: yield* googleAuth.signedIn },
      github: { available: clientId !== "", signedIn: Option.isSome(yield* githubToken) },
      secretScan:
        (yield* findGitleaks().pipe(
          Effect.provide(services),
          Effect.orElseSucceed(() => null),
        )) !== null,
    } satisfies MajordomeBackupStatus;
  });

  const notAVault: MajordomeBackupStatus = {
    isVault: false,
    lastSavedAt: null,
    saveError: null,
    paused: null,
    remote: null,
    folder: null,
    drive: null,
    hasPassphrase: false,
    googleDrive: { available: googleAuth.available, signedIn: false },
    github: { available: clientId !== "", signedIn: false },
    secretScan: false,
  };

  const getStatus: MajordomeBackup["Service"]["getStatus"] = Effect.fn("MajordomeBackup.getStatus")(
    function* (input) {
      const vaultRoot = yield* vaultRootOf(input.projectId);
      return vaultRoot === undefined ? notAVault : yield* statusOf(vaultRoot);
    },
  );

  const backUpNow: MajordomeBackup["Service"]["backUpNow"] = Effect.fn("MajordomeBackup.backUpNow")(
    function* (input) {
      const vaultRoot = yield* requireVault(input.projectId);
      yield* runCycle(
        vaultRoot,
        input.peerOnly === true ? { peerOnly: true } : { forceCopies: true },
      );
      return yield* statusOf(vaultRoot);
    },
  );

  const checkPassphrase = Effect.fn("MajordomeBackup.checkPassphrase")(function* (
    passphrase: string,
  ) {
    if (passphrase.length < MIN_PASSPHRASE_LENGTH) {
      return yield* vaultError(
        `Use a passphrase of at least ${MIN_PASSPHRASE_LENGTH} characters; a few unrelated words work well.`,
      );
    }
  });

  const forgetPassphrase = (vaultRoot: string) =>
    passphrases.remove(passphraseKey(vaultRoot)).pipe(Effect.ignore);

  const applyChange = Effect.fn("MajordomeBackup.applyChange")(function* (
    vaultRoot: string,
    change: MajordomeBackupChange,
  ) {
    switch (change.type) {
      case "set-folder": {
        yield* checkPassphrase(change.passphrase);
        const folder = yield* validateBackupFolder({
          folder: change.path,
          vaultRoot,
          homeDirectory,
        }).pipe(
          Effect.provide(services),
          Effect.mapError((cause) => vaultError(cause.message, cause)),
        );
        yield* passphrases
          .set(passphraseKey(vaultRoot), change.passphrase)
          .pipe(Effect.mapError((cause) => vaultError(cause.message, cause)));
        yield* updateState(vaultRoot, {
          folder: { path: folder, keep: FOLDER_BACKUP_KEEP },
          lastFolderBackupAt: undefined,
          lastFolderFile: undefined,
          folderError: undefined,
        });
        // The first copy right away, so the person sees it work.
        return yield* runCycle(vaultRoot, { forceCopies: true });
      }
      case "remove-folder":
        if ((yield* readState(vaultRoot)).drive === undefined) yield* forgetPassphrase(vaultRoot);
        return yield* updateState(vaultRoot, {
          folder: undefined,
          lastFolderBackupAt: undefined,
          lastFolderFile: undefined,
          folderError: undefined,
        });
      case "set-syncing":
        yield* updateState(vaultRoot, {
          syncing: change.enabled,
          syncPause: undefined,
          syncError: undefined,
        });
        return change.enabled ? yield* runCycle(vaultRoot) : undefined;
      case "disconnect-github":
        return yield* secrets
          .remove(GITHUB_TOKEN_SECRET)
          .pipe(
            Effect.mapError((cause) => vaultError("Could not forget the GitHub sign-in.", cause)),
          );
      case "set-passphrase":
        yield* checkPassphrase(change.passphrase);
        return yield* passphrases
          .set(passphraseKey(vaultRoot), change.passphrase)
          .pipe(Effect.mapError((cause) => vaultError(cause.message, cause)));
      case "disconnect-google-drive":
        yield* googleAuth
          .disconnect()
          .pipe(Effect.mapError((cause) => vaultError(cause.message, cause)));
        if ((yield* readState(vaultRoot)).folder === undefined) yield* forgetPassphrase(vaultRoot);
        return yield* updateState(vaultRoot, {
          drive: undefined,
          lastDriveBackupAt: undefined,
          lastDriveFile: undefined,
          driveError: undefined,
          driveProblem: undefined,
        });
    }
  });

  const configure: MajordomeBackup["Service"]["configure"] = Effect.fn("MajordomeBackup.configure")(
    function* (input) {
      const vaultRoot = yield* requireVault(input.projectId);
      yield* applyChange(vaultRoot, input.change);
      return yield* statusOf(vaultRoot);
    },
  );

  const linkPeer: MajordomeBackup["Service"]["linkPeer"] = Effect.fn("MajordomeBackup.linkPeer")(
    function* (input) {
      const vaultRoot = yield* requireVault(input.projectId);
      yield* peers
        .link({ vaultRoot, url: input.url, credential: input.credential, label: input.label })
        .pipe(Effect.mapError((error) => vaultError(error.message)));
      yield* runCycle(vaultRoot);
      return yield* statusOf(vaultRoot);
    },
  );

  const unlinkPeer: MajordomeBackup["Service"]["unlinkPeer"] = Effect.fn(
    "MajordomeBackup.unlinkPeer",
  )(function* (input) {
    const vaultRoot = yield* requireVault(input.projectId);
    yield* peers.unlink(vaultRoot);
    yield* updateState(vaultRoot, { peerPause: undefined });
    return yield* statusOf(vaultRoot);
  });

  /**
   * The vault's GitHub remote, however it is reached. Notes that already have a repository keep
   * it: a second one would leave this computer and the others on different copies.
   */
  const gitHubRemoteOf = Effect.fn("MajordomeBackup.gitHubRemoteOf")(function* (vaultRoot: string) {
    const state = yield* readState(vaultRoot);
    const remote = yield* resolveVaultRemote({
      cwd: vaultRoot,
      preferred: state.remoteName ?? null,
    }).pipe(
      Effect.provide(services),
      Effect.orElseSucceed(() => null),
    );
    return remote !== null && remoteHost(remote.url) === "github.com" ? remote.name : null;
  });

  /**
   * Sends the vault to GitHub with this sign-in. A vault cloned from GitHub (a new server) keeps
   * its repository when `reuseGitHubRemote`; otherwise a new private repository is created.
   */
  const connectWithToken = Effect.fn("MajordomeBackup.connectWithToken")(function* (
    vaultRoot: string,
    token: string,
    options: { readonly reuseGitHubRemote: boolean },
  ) {
    const existing = options.reuseGitHubRemote ? yield* gitHubRemoteOf(vaultRoot) : null;
    const remoteName = existing ?? (yield* addBackupRepo(vaultRoot, token));
    yield* updateState(vaultRoot, {
      remoteName,
      syncing: true,
      syncPause: undefined,
      syncError: undefined,
      signInRefusedAt: undefined,
    });
    // The first backup to a new repository scans and sends the whole history, which can take
    // minutes; the sign-in dialog does not wait for it.
    yield* runCycle(vaultRoot).pipe(Effect.forkIn(layerScope));
    return yield* statusOf(vaultRoot);
  });

  /** Creates the private repository and adds it as a remote; returns the remote's name. */
  const addBackupRepo = Effect.fn("MajordomeBackup.addBackupRepo")(function* (
    vaultRoot: string,
    token: string,
  ) {
    const repo = yield* createBackupRepo(token).pipe(
      Effect.provide(services),
      Effect.mapError((cause) => vaultError(cause.message, cause)),
    );
    return yield* vaultLock
      .withLock(
        vaultRoot,
        Effect.gen(function* () {
          const remotes = listLines(
            (yield* git.execute({
              operation: "majordome.githubRemote",
              cwd: vaultRoot,
              args: ["remote"],
            })).stdout,
          );
          const name = remotes.includes("origin") ? "majordome" : "origin";
          yield* git.execute({
            operation: "majordome.githubRemote",
            cwd: vaultRoot,
            args: remotes.includes(name)
              ? ["remote", "set-url", name, repo.cloneUrl]
              : ["remote", "add", name, repo.cloneUrl],
            writesSharedConfig: true,
          });
          return name;
        }),
      )
      .pipe(
        Effect.provide(services),
        Effect.mapError((cause) =>
          vaultError(
            "Could not link your notes to their copy on GitHub. Connect GitHub again.",
            cause,
          ),
        ),
      );
  });

  const connectGitHubStart: MajordomeBackup["Service"]["connectGitHubStart"] = Effect.fn(
    "MajordomeBackup.connectGitHubStart",
  )(function* (input) {
    const vaultRoot = yield* requireVault(input.projectId);
    if (clientId === "") {
      return yield* vaultError("Connecting GitHub is not set up on this server yet.");
    }
    const token = yield* githubToken;
    let prompt: MajordomeGitHubConnectPrompt;
    let work: Effect.Effect<MajordomeBackupStatus, MajordomeVaultError>;
    if (Option.isSome(token)) {
      prompt = { status: "signed-in" };
      work = connectWithToken(vaultRoot, token.value, { reuseGitHubRemote: false });
    } else {
      const code = yield* requestDeviceCode(clientId).pipe(
        Effect.provide(services),
        Effect.mapError((cause) => vaultError(cause.message, cause)),
      );
      prompt = {
        status: "code",
        userCode: code.userCode,
        verificationUri: code.verificationUri,
        expiresAt: code.expiresAt,
      };
      work = pollDeviceToken({ clientId, code }).pipe(
        Effect.provide(services),
        Effect.mapError((cause) => vaultError(cause.message, cause)),
        Effect.tap((accessToken) =>
          secrets
            .set(GITHUB_TOKEN_SECRET, new TextEncoder().encode(accessToken))
            .pipe(
              Effect.mapError((cause) =>
                vaultError("Could not save the GitHub sign-in on this computer. Try again.", cause),
              ),
            ),
        ),
        Effect.flatMap((accessToken) =>
          connectWithToken(vaultRoot, accessToken, { reuseGitHubRemote: true }),
        ),
      );
    }
    const deferred = yield* Deferred.make<MajordomeBackupStatus, MajordomeVaultError>();
    const fiber = yield* work.pipe(
      Effect.provide(services),
      Deferred.into(deferred),
      Effect.forkIn(layerScope),
    );
    const previous = yield* Ref.modify(pending, (current) => [
      current.get(vaultRoot),
      new Map(current).set(vaultRoot, { deferred, fiber }),
    ]);
    if (previous !== undefined) {
      yield* Deferred.fail(
        previous.deferred,
        vaultError("A newer GitHub sign-in replaced this one."),
      );
      yield* Fiber.interrupt(previous.fiber);
    }
    return prompt;
  });

  const connectGitHubWait: MajordomeBackup["Service"]["connectGitHubWait"] = Effect.fn(
    "MajordomeBackup.connectGitHubWait",
  )(function* (input) {
    const vaultRoot = yield* requireVault(input.projectId);
    const current = (yield* Ref.get(pending)).get(vaultRoot);
    if (current === undefined)
      return yield* vaultError("No GitHub sign-in is in progress. Start again.");
    return yield* Deferred.await(current.deferred);
  });

  const connectGitHubCancel: MajordomeBackup["Service"]["connectGitHubCancel"] = Effect.fn(
    "MajordomeBackup.connectGitHubCancel",
  )(function* (input) {
    const vaultRoot = yield* vaultRootOf(input.projectId);
    if (vaultRoot === undefined) return;
    const current = (yield* Ref.get(pending)).get(vaultRoot);
    if (current === undefined) return;
    yield* Deferred.fail(current.deferred, vaultError("The GitHub sign-in was cancelled."));
    yield* Fiber.interrupt(current.fiber);
  });

  const connectGoogleDriveStart: MajordomeBackup["Service"]["connectGoogleDriveStart"] = Effect.fn(
    "MajordomeBackup.connectGoogleDriveStart",
  )(function* (input) {
    const vaultRoot = yield* requireVault(input.projectId);
    if (!googleAuth.available) {
      return yield* vaultError("Connecting Google Drive is not set up on this server yet.");
    }
    const passphrase = yield* passphrases
      .get(passphraseKey(vaultRoot))
      .pipe(Effect.mapError((cause) => vaultError(cause.message, cause)));
    if (Option.isNone(passphrase)) {
      return yield* vaultError("Choose a passphrase for your backups first.");
    }
    const prompt = yield* googleAuth
      .start()
      .pipe(Effect.mapError((cause) => vaultError(cause.message, cause)));
    return prompt.status === "signed-in"
      ? prompt
      : {
          status: "code" as const,
          userCode: prompt.userCode,
          verificationUri: prompt.verificationUrl,
          expiresAt: prompt.expiresAt,
        };
  });

  const connectGoogleDriveWait: MajordomeBackup["Service"]["connectGoogleDriveWait"] = Effect.fn(
    "MajordomeBackup.connectGoogleDriveWait",
  )(function* (input) {
    const vaultRoot = yield* requireVault(input.projectId);
    yield* googleAuth.wait().pipe(Effect.mapError((cause) => vaultError(cause.message, cause)));
    const state = yield* readState(vaultRoot);
    yield* updateState(vaultRoot, {
      drive: state.drive ?? {},
      driveError: undefined,
      driveProblem: undefined,
    });
    // The first copy right away, so the person sees it work.
    yield* runCycle(vaultRoot, { forceCopies: true });
    return yield* statusOf(vaultRoot);
  });

  const connectGoogleDriveCancel: MajordomeBackup["Service"]["connectGoogleDriveCancel"] =
    Effect.fn("MajordomeBackup.connectGoogleDriveCancel")(function* () {
      yield* googleAuth.cancel();
    });

  return MajordomeBackup.of({
    start,
    getStatus,
    backUpNow,
    configure,
    linkPeer,
    unlinkPeer,
    connectGitHubStart,
    connectGitHubWait,
    connectGitHubCancel,
    connectGoogleDriveStart,
    connectGoogleDriveWait,
    connectGoogleDriveCancel,
    runCycle,
  });
});

export const layer = Layer.effect(MajordomeBackup, make()).pipe(
  Layer.provide(GoogleDriveAuth.layer),
  Layer.provide(BackupPassphraseStore.layer),
  Layer.provide(VaultActiveRuns.layer),
  Layer.provide(ProcessRunner.layer),
);
