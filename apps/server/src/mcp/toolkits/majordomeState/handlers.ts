import * as Effect from "effect/Effect";

import * as MajordomeStateReport from "../../../majordome/MajordomeStateReport.ts";
import * as ThreadManagementService from "../../../orchestration-v2/ThreadManagementService.ts";
import * as McpInvocationContext from "../../McpInvocationContext.ts";
import * as McpToolAccess from "../../McpToolAccess.ts";
import { MajordomeStateToolkit } from "./tools.ts";

/** A conversation's own project, when it asked without naming one. */
const callingProject = Effect.gen(function* () {
  const scope = yield* McpInvocationContext.McpInvocationContext;
  if (scope.thread === undefined) return undefined;
  const threads = yield* ThreadManagementService.ThreadManagementService;
  const thread = yield* threads
    .getThreadShell(scope.thread.threadId)
    .pipe(Effect.orElseSucceed(() => null));
  return thread?.projectId;
});

const handlers = {
  // A conversation here, or a full-access client such as `majord state`; never another machine.
  get_majordome_state: McpToolAccess.readsAsOwner((input) =>
    Effect.gen(function* () {
      const report = (yield* MajordomeStateReport.MajordomeStateReport).report;
      if (input.projectId !== undefined) return yield* report({ projectId: input.projectId });
      const conversationProjectId = yield* callingProject;
      return yield* report(conversationProjectId === undefined ? {} : { conversationProjectId });
    }),
  ),
} satisfies McpToolAccess.Handlers<typeof MajordomeStateToolkit.tools>;

export const layer = McpToolAccess.toLayer(MajordomeStateToolkit, handlers);
