import { expect, it } from "@effect/vitest";
import { EnvironmentId, ProviderInstanceId, ThreadId } from "@t3tools/contracts";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Stream from "effect/Stream";

import * as MajordomeStateReport from "../../../majordome/MajordomeStateReport.ts";
import * as ThreadManagement from "../../../orchestration-v2/ThreadManagementService.ts";
import * as McpInvocationContext from "../../McpInvocationContext.ts";
import * as McpToolAccess from "../../McpToolAccess.ts";
import { liveThreadShell } from "../../McpToolAccess.testkit.ts";
import * as MajordomeStateHandlers from "./handlers.ts";
import { MajordomeStateToolkit } from "./tools.ts";

const threadId = ThreadId.make("thread:assistant");

const state: MajordomeStateReport.MajordomeState = {
  checkedAt: "2026-12-14T09:00:00.000Z",
  app: null,
  notesFolders: [],
  serverMove: null,
  keepInStep: [],
  connectedClients: [],
  aiAccounts: [],
  hostedStanding: null,
  recentFailures: null,
  notesFolderStatus: null,
  unreadable: [],
};

type Caller = "thread" | "full-access client" | "read-only client" | "linked machine";

const scopeOf = (caller: Caller): McpInvocationContext.McpInvocationScope => ({
  environmentId: EnvironmentId.make("environment:home"),
  requestNamespace: caller === "thread" ? "provider:assistant" : "client:outside",
  thread:
    caller === "thread"
      ? {
          threadId,
          providerSessionId: "provider:assistant",
          providerInstanceId: ProviderInstanceId.make("codex"),
        }
      : undefined,
  client:
    caller === "thread"
      ? undefined
      : {
          sessionId: "session:outside",
          label: caller,
          access: caller === "read-only client" ? "read-only" : "full-access",
          ...(caller === "linked machine" ? { linked: true } : {}),
        },
  capabilities: new Set(["orchestration" as const]),
  issuedAt: 0,
});

const askAs = Effect.fn("test.askAs")(function* (
  caller: Caller,
  params: { readonly projectId?: string },
) {
  const asked: Array<unknown> = [];
  const { result, listed } = yield* Effect.gen(function* () {
    const toolkit = yield* MajordomeStateToolkit;
    const result = yield* toolkit.handle("get_majordome_state", params).pipe(
      Stream.unwrap,
      Stream.runCollect,
      Effect.map((parts) => parts.at(-1)?.result),
    );
    // What `/mcp` asks before listing the tool, from inside the same request.
    const listed = yield* Effect.sync(McpInvocationContext.hiddenUnlessOwnCaller);
    return { result, listed };
  }).pipe(
    Effect.provide(
      McpToolAccess.HandlersLayer.layer(MajordomeStateHandlers.layer).pipe(
        Layer.provideMerge(
          Layer.mergeAll(
            Layer.succeed(McpInvocationContext.McpInvocationContext, scopeOf(caller)),
            Layer.mock(ThreadManagement.ThreadManagementService)({
              getThreadShell: () => Effect.succeed(liveThreadShell(threadId)),
            }),
            Layer.mock(MajordomeStateReport.MajordomeStateReport)({
              report: (input) => {
                asked.push(input);
                return Effect.succeed(state);
              },
            }),
          ),
        ),
      ),
    ),
  );
  return { result, asked, listed };
});

it.effect("answers a full-access client from outside, for the notes folder it names", () =>
  Effect.gen(function* () {
    const { result, asked, listed } = yield* askAs("full-access client", {
      projectId: "project:ada-notes",
    });
    expect(result).toEqual(state);
    expect(asked).toEqual([{ projectId: "project:ada-notes" }]);
    expect(listed).toBe(true);
  }),
);

it.effect("answers a conversation, about its own project unless it names one", () =>
  Effect.gen(function* () {
    const { result, asked, listed } = yield* askAs("thread", {});
    expect(result).toEqual(state);
    expect(asked).toEqual([{ conversationProjectId: "project:mcp-test" }]);
    expect(listed).toBe(true);
  }),
);

it.effect("refuses, and does not list it for, a read-only client or another machine", () =>
  Effect.gen(function* () {
    for (const caller of ["read-only client", "linked machine"] as const) {
      const { result, asked, listed } = yield* askAs(caller, {});
      expect(result).toMatchObject({ code: "capability_denied" });
      expect(asked).toEqual([]);
      expect(listed).toBe(false);
    }
  }),
);
