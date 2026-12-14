import { OrchestratorMcpFailure } from "@t3tools/contracts";
import * as Schema from "effect/Schema";
import { McpSchema, Tool, Toolkit } from "effect/ai";

import * as MajordomeStateReport from "../../../majordome/MajordomeStateReport.ts";
import * as ThreadManagementService from "../../../orchestration-v2/ThreadManagementService.ts";
import * as McpInvocationContext from "../../McpInvocationContext.ts";

const GetMajordomeStateTool = Tool.make("get_majordome_state", {
  description:
    "Read what this Majordome install records, side by side: server moves, which machine the notes stay in step with, connected devices, AI sign-ins, the hosted server's standing and failures logged in the last day. Use it when a settings screen and reality disagree, or something silently doesn't work. A null part is explained in `unreadable`.",
  parameters: Schema.Struct({
    projectId: Schema.optionalKey(Schema.String).annotate({
      description: "A project id from `notesFolders`.",
    }),
  }),
  success: MajordomeStateReport.MajordomeState,
  failure: OrchestratorMcpFailure,
  failureMode: "return",
  dependencies: [
    McpInvocationContext.McpInvocationContext,
    ThreadManagementService.ThreadManagementService,
    MajordomeStateReport.MajordomeStateReport,
  ],
})
  .annotate(Tool.Title, "Check what Majordome records")
  .annotate(Tool.Readonly, true)
  .annotate(Tool.Destructive, false)
  .annotate(Tool.Idempotent, true)
  // One call to the service that makes Majordome servers, about a hosted one.
  .annotate(Tool.OpenWorld, true)
  // It lists who is connected and what failed: conversations here and full-access clients only.
  .annotate(McpSchema.EnabledWhen, McpInvocationContext.hiddenUnlessOwnCaller);

export const MajordomeStateToolkit = Toolkit.make(GetMajordomeStateTool);
