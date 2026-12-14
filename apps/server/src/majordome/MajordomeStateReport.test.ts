import * as NodeServices from "@effect/platform-node/NodeServices";
import type {
  AuthClientSession,
  ExecutionEnvironmentDescriptor,
  ServerProvider,
} from "@t3tools/contracts";
import { assert, describe, it } from "@effect/vitest";
import * as HostProcess from "@t3tools/shared/HostProcess";
import { HOSTED_SERVER_NAME } from "@t3tools/shared/majordome";
import * as Context from "effect/Context";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as TestClock from "effect/testing/TestClock";
import { HttpClient, HttpClientResponse } from "effect/http";

import * as EnvironmentAuth from "../auth/EnvironmentAuth.ts";
import * as ServerConfig from "../config.ts";
import * as ServerEnvironment from "../environment/ServerEnvironment.ts";
import * as ProjectStore from "../orchestration-v2/ProjectStore.ts";
import * as ProviderRegistry from "../provider/ProviderRegistry.ts";
import * as MajordomeSettings from "./MajordomeSettings.ts";
import * as MajordomeStateReport from "./MajordomeStateReport.ts";
import { VAULT_CONFIG_DIRNAME } from "./vaultConfig.ts";
import * as VaultLock from "./VaultLock.ts";

const testLayer = NodeServices.layer;

const encodeState = Schema.encodeEffect(MajordomeStateReport.MajordomeState);

const HOSTED_URL = "https://majordome-ada.example.com";
const SESSION_TOKEN = "session-token-ada-123";
const ACCOUNT_EMAIL = "ada@example.com";

const backupHealth: Pick<MajordomeSettings.MajordomeStatus, "backup" | "routines"> = {
  backup: null,
  routines: {
    runBy: "another computer",
    blocked: null,
    limits: null,
    pausedForToday: false,
  },
};

interface Broker {
  /** What it says about a server; null answers nothing usable, as when it cannot be reached. */
  standing: { readonly stopped: boolean; readonly deleteAt?: number | null } | null;
  readonly asked: Array<string>;
}

const brokerClient = (broker: Broker) =>
  HttpClient.make((request) =>
    Effect.sync(() => {
      const url = new URL(request.url);
      if (url.pathname !== "/v1/hosted/standing") {
        return HttpClientResponse.fromWeb(request, new Response(null, { status: 404 }));
      }
      const address = request.urlParams.params.find(([key]) => key === "address")?.[1];
      broker.asked.push(String(address));
      return HttpClientResponse.fromWeb(
        request,
        broker.standing === null
          ? new Response(null, { status: 502 })
          : Response.json(broker.standing),
      );
    }),
  );

/** One install with its own state folder, and Ada's notes folder. */
const HOME = "/home/ada";

const makeInstall = Effect.fn("test.makeInstall")(function* (input: {
  readonly broker: Broker;
  readonly sessionsFail?: boolean;
  /** What the settings could not read about the notes folder. */
  readonly healthUnreadable?: ReadonlyArray<{ readonly part: string; readonly reason: string }>;
}) {
  const fs = yield* FileSystem.FileSystem;
  const config = Context.get(
    yield* Layer.build(ServerConfig.layerTest(process.cwd(), { prefix: "majordome-state-" })),
    ServerConfig.ServerConfig,
  );
  const notes = yield* fs.makeTempDirectoryScoped({ prefix: "majordome-state-notes-" });
  yield* fs.makeDirectory(`${notes}/${VAULT_CONFIG_DIRNAME}`, { recursive: true });
  yield* fs.makeDirectory(`${config.stateDir}/majordome`, { recursive: true });
  /** Writes a file in the install's `majordome` state folder. */
  const write = (name: string, contents: string) =>
    fs.writeFileString(`${config.stateDir}/majordome/${name}`, contents);
  const issuedAt = DateTime.makeUnsafe(Date.parse("2026-12-01T09:00:00.000Z"));
  const built = yield* Layer.build(Layer.fresh(MajordomeStateReport.layer)).pipe(
    Effect.provide(
      Layer.mergeAll(
        Layer.succeed(ServerConfig.ServerConfig, config),
        Layer.fresh(VaultLock.layer),
        Layer.succeed(HttpClient.HttpClient, brokerClient(input.broker)),
        Layer.mock(ServerEnvironment.ServerEnvironment)({
          getDescriptor: Effect.succeed({
            environmentId: "env-ada-laptop",
            label: "Ada's laptop",
            platform: { os: "darwin", arch: "arm64" },
            serverVersion: "0.10.126",
          } as unknown as ExecutionEnvironmentDescriptor),
        }),
        Layer.mock(ProjectStore.ProjectStoreV2)({
          list: () =>
            Effect.succeed([
              {
                projectId: "project-ada-notes",
                title: "Ada's notes",
                workspaceRoot: notes,
                archivedAt: null,
              },
            ] as unknown as ReadonlyArray<ProjectStore.ProjectRow>),
        }),
        Layer.mock(EnvironmentAuth.EnvironmentAuth)({
          listSessions: () =>
            input.sessionsFail === true
              ? Effect.die(new Error("The sessions table is locked."))
              : Effect.succeed([
                  {
                    sessionId: SESSION_TOKEN,
                    subject: "one-time-token",
                    scopes: [],
                    method: "dpop-access-token",
                    client: {
                      label: "Ada's phone",
                      deviceType: "mobile",
                      os: "iOS",
                      ipAddress: "192.0.2.7",
                      userAgent: "Majordome/1 (iPhone)",
                    },
                    issuedAt,
                    expiresAt: DateTime.add(issuedAt, { days: 30 }),
                    lastConnectedAt: issuedAt,
                    connected: false,
                    current: false,
                  },
                ] as unknown as ReadonlyArray<AuthClientSession>),
        }),
        Layer.mock(ProviderRegistry.ProviderRegistry)({
          getProviders: Effect.succeed([
            {
              instanceId: "claudeAgent",
              driver: "claudeAgent",
              enabled: true,
              installed: true,
              version: "2.0.0",
              status: "ready",
              auth: { status: "authenticated", email: ACCOUNT_EMAIL, label: "Claude Max" },
              checkedAt: "2026-12-14T08:00:00.000Z",
              models: [],
            },
          ] as unknown as ReadonlyArray<ServerProvider>),
        }),
        Layer.mock(MajordomeSettings.MajordomeSettings)({
          notesFolderHealth: () =>
            Effect.succeed({ ...backupHealth, unreadable: input.healthUnreadable ?? [] }),
        }),
      ),
    ),
    Effect.provideService(HostProcess.Environment, {}),
    Effect.provideService(HostProcess.HomeDirectory, HOME),
  );
  return {
    report: Context.get(built, MajordomeStateReport.MajordomeStateReport).report,
    notes,
    write,
    stateDir: config.stateDir,
    traceFilePath: config.serverTracePath,
  };
});

const finishedHostedMove = (notes: string) =>
  JSON.stringify({
    move: {
      id: "move-1",
      projectId: "project-ada-notes",
      vaultRoot: notes,
      title: "Ada's notes",
      startedAt: "2026-12-10T10:00:00.000Z",
      location: "fra",
      phase: "ready",
      steps: [
        { id: "start", state: "done" },
        { id: "pair", state: "done" },
        { id: "notes", state: "done" },
      ],
      routinesOnServer: true,
      url: HOSTED_URL,
      environmentId: "env-ada-hosted",
      serverLabel: HOSTED_SERVER_NAME,
      hosted: true,
    },
    removal: null,
  });

it.layer(testLayer)("MajordomeStateReport", (it) => {
  it.effect("shows a finished move to a hosted server beside a missing link", () =>
    Effect.gen(function* () {
      const broker: Broker = { standing: { stopped: false }, asked: [] };
      const { report, notes, write, stateDir } = yield* makeInstall({ broker });
      yield* write("server-move.json", finishedHostedMove(notes));
      yield* write("peers.json", JSON.stringify({ vaults: {} }));

      const state = yield* report({});

      assert.deepStrictEqual(state.unreadable, []);
      assert.deepStrictEqual(
        state.notesFolders?.map((folder) => ({ ...folder })),
        [{ projectId: "project-ada-notes", title: "Ada's notes", path: notes, archived: false }],
      );
      assert.deepStrictEqual(state.serverMove?.move, {
        projectId: "project-ada-notes",
        notesFolder: "Ada's notes",
        startedAt: "2026-12-10T10:00:00.000Z",
        phase: "ready",
        location: "fra",
        hosted: true,
        own: false,
        routinesOnServer: true,
        server: {
          name: null,
          url: HOSTED_URL,
          label: HOSTED_SERVER_NAME,
          environmentId: "env-ada-hosted",
        },
        steps: [
          { id: "start", state: "done", problem: null },
          { id: "pair", state: "done", problem: null },
          { id: "notes", state: "done", problem: null },
        ],
      });
      assert.deepStrictEqual(state.keepInStep, [
        {
          projectId: "project-ada-notes",
          title: "Ada's notes",
          path: notes,
          summary: "Not kept in step with another machine: no link is recorded.",
          link: null,
          heardFrom: null,
          syncRunning: false,
        },
      ]);
      assert.deepStrictEqual(state.hostedStanding, {
        address: HOSTED_URL,
        because: "moved to",
        stopped: false,
        deleteAt: null,
      });
      assert.deepStrictEqual(broker.asked, [HOSTED_URL]);
      assert.deepStrictEqual(state.notesFolderStatus, {
        projectId: "project-ada-notes",
        ...backupHealth,
      });
      // No trace file yet: nothing found, and the report says it knows nothing of the day.
      assert.deepStrictEqual(state.recentFailures?.failures, []);
      assert.strictEqual(state.recentFailures?.complete, false);
      assert.strictEqual(state.app?.label, "Ada's laptop");
      assert.strictEqual(state.app?.hosted, false);
      assert.strictEqual(state.app?.home, stateDir);
    }),
  );

  it.effect("says when the hosted server it keeps in step with was stopped", () =>
    Effect.gen(function* () {
      const deleteAt = Date.parse("2027-01-05T00:00:00.000Z");
      const broker: Broker = { standing: { stopped: true, deleteAt }, asked: [] };
      const { report, notes, write } = yield* makeInstall({ broker });
      yield* write(
        "peers.json",
        JSON.stringify({
          vaults: {
            [notes]: {
              link: {
                url: HOSTED_URL,
                environmentId: "env-ada-hosted",
                label: HOSTED_SERVER_NAME,
                sessionAt: "2026-12-10T10:00:00.000Z",
                problem: "Could not reach Majordome server.",
                misses: 4,
              },
            },
          },
        }),
      );

      const state = yield* report({});

      assert.strictEqual(state.serverMove, null);
      assert.deepStrictEqual(state.keepInStep?.[0]?.link, {
        url: HOSTED_URL,
        label: HOSTED_SERVER_NAME,
        environmentId: "env-ada-hosted",
        sessionAt: "2026-12-10T10:00:00.000Z",
        lastInStepAt: null,
        problem: "Could not reach Majordome server.",
        needsReconnect: false,
        misses: 4,
      });
      assert.deepStrictEqual(state.hostedStanding, {
        address: HOSTED_URL,
        because: "kept in step",
        stopped: true,
        deleteAt: "2027-01-05T00:00:00.000Z",
      });
    }),
  );

  it.effect("turns a part it cannot read into null with a reason", () =>
    Effect.gen(function* () {
      const broker: Broker = { standing: null, asked: [] };
      const { report, notes, write } = yield* makeInstall({ broker, sessionsFail: true });
      yield* write("server-move.json", finishedHostedMove(notes));
      yield* write("peers.json", "{ not json");

      const state = yield* report({});

      assert.strictEqual(state.keepInStep, null);
      assert.strictEqual(state.connectedClients, null);
      assert.strictEqual(state.hostedStanding, null);
      assert.deepStrictEqual(
        state.unreadable.map((entry) => entry.part),
        ["keepInStep", "connectedClients", "hostedStanding"],
      );
      assert.include(
        state.unreadable.find((entry) => entry.part === "keepInStep")?.reason,
        "peers.json",
      );
      assert.include(
        state.unreadable.find((entry) => entry.part === "hostedStanding")?.reason,
        "could not be reached",
      );
      // The parts it could read are still there.
      assert.strictEqual(state.serverMove?.move?.phase, "ready");
      assert.strictEqual(state.aiAccounts?.length, 1);
    }),
  );

  it.effect("never carries a token, an address the client came from or an account's email", () =>
    Effect.gen(function* () {
      const broker: Broker = { standing: { stopped: false }, asked: [] };
      const { report, traceFilePath } = yield* makeInstall({ broker });
      const fs = yield* FileSystem.FileSystem;
      const now = Date.parse("2026-12-14T12:00:00.000Z");
      yield* TestClock.setTime(now);
      const endNanos = `${BigInt(now - 60_000) * 1_000_000n}`;
      yield* fs.writeFileString(
        traceFilePath,
        `${JSON.stringify({
          type: "effect-span",
          name: "majordome.peerRemote.link",
          traceId: "trace-ada-1",
          spanId: "span-1",
          startTimeUnixNano: endNanos,
          endTimeUnixNano: endNanos,
          durationMs: 0,
          attributes: {},
          events: [],
          exit: {
            _tag: "Failure",
            cause: `LinkError: Bearer ${SESSION_TOKEN} refused for ${ACCOUNT_EMAIL} at ${HOME}/notes/pair#token=${SESSION_TOKEN}`,
          },
        })}\n`,
      );

      const state = yield* report({ projectId: "project-ada-notes" });
      const encoded = JSON.stringify(yield* encodeState(state));

      assert.strictEqual(
        state.recentFailures?.failures[0]?.message,
        "LinkError: Bearer <redacted> refused for <email> at ~/notes/pair#token=<redacted>",
      );

      assert.deepStrictEqual(state.connectedClients, [
        {
          label: "Ada's phone",
          kind: "mobile",
          os: "iOS",
          browser: null,
          method: "dpop-access-token",
          subject: "one-time-token",
          createdAt: "2026-12-01T09:00:00.000Z",
          expiresAt: "2026-12-31T09:00:00.000Z",
          lastSeenAt: "2026-12-01T09:00:00.000Z",
          connectedNow: false,
        },
      ]);
      assert.deepStrictEqual(state.aiAccounts, [
        {
          instanceId: "claudeAgent",
          ai: "Claude",
          enabled: true,
          installed: true,
          state: "ready",
          signIn: "signed in",
          message: null,
          checkedAt: "2026-12-14T08:00:00.000Z",
        },
      ]);
      for (const secret of [SESSION_TOKEN, ACCOUNT_EMAIL, "192.0.2.7", "Majordome/1"]) {
        assert.notInclude(encoded, secret);
      }
      assert.notMatch(encoded, /"[^"]*(token|secret|hash|email|password)[^"]*":/i);
      // No move and no link: nothing to ask the broker about.
      assert.deepStrictEqual(broker.asked, []);
    }),
  );

  it.effect("lists why the notes folder's backup could not be read", () =>
    Effect.gen(function* () {
      const broker: Broker = { standing: { stopped: false }, asked: [] };
      const { report } = yield* makeInstall({
        broker,
        healthUnreadable: [{ part: "backup", reason: `Git failed in ${HOME}/notes.` }],
      });

      const state = yield* report({});

      assert.deepStrictEqual(state.unreadable, [
        { part: "notesFolderStatus.backup", reason: "Git failed in ~/notes." },
      ]);
    }),
  );

  it.effect("falls back to the only notes folder for a conversation in another project", () =>
    Effect.gen(function* () {
      const broker: Broker = { standing: { stopped: false }, asked: [] };
      const { report } = yield* makeInstall({ broker });

      const state = yield* report({ conversationProjectId: "project-ada-code" });

      assert.strictEqual(state.notesFolderStatus?.projectId, "project-ada-notes");
      assert.deepStrictEqual(state.unreadable, []);
    }),
  );
});

describe("redactForReport", () => {
  it("hides credentials, email addresses and the home folder", () => {
    assert.strictEqual(
      MajordomeStateReport.redactForReport(
        [
          "GET https://example.com/cb?code=abc123&state=xyz&lang=en",
          "access_token=t1 refresh_token=t2 password=hunter2 key=k secret=s",
          "https://example.com/pair#token=0123abcd",
          "Authorization: Bearer eyJhbGciOi.payload.sig",
          "Mail ada.lovelace+notes@example.co.uk about it",
          "Could not read /home/ada/notes/me.md or /home/ada",
        ].join("\n"),
        "/home/ada/",
      ),
      [
        "GET https://example.com/cb?code=<redacted>&state=<redacted>&lang=en",
        "access_token=<redacted> refresh_token=<redacted> password=<redacted> key=<redacted> secret=<redacted>",
        "https://example.com/pair#token=<redacted>",
        "Authorization: Bearer <redacted>",
        "Mail <email> about it",
        "Could not read ~/notes/me.md or ~",
      ].join("\n"),
    );
  });

  it("leaves ordinary text alone, and a home of / unreplaced", () => {
    const text = "The new server no longer accepts this computer's connection.";
    assert.strictEqual(MajordomeStateReport.redactForReport(text, "/"), text);
  });
});
