import * as NodeServices from "@effect/platform-node/NodeServices";
import { it as effectIt } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Path from "effect/Path";
import { HttpClient } from "effect/http";
import { expect } from "vite-plus/test";

import * as ClaudeResetCredits from "./claudeResetCredits.ts";

const writeLogin = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const directory = yield* fs.makeTempDirectoryScoped();
  yield* fs.writeFileString(
    path.join(directory, ".credentials.json"),
    '{"claudeAiOauth":{"accessToken":"oauth-token"}}',
  );
  const accountConfigPath = path.join(directory, ".claude.json");
  yield* fs.writeFileString(accountConfigPath, '{"oauthAccount":{"organizationUuid":"org-1"}}');
  return { configDir: directory, accountConfigPath };
});

const refuseRequests = HttpClient.make(() => Effect.die("must not send a request"));

effectIt.layer(NodeServices.layer)("Claude reset credits", (it) => {
  it.effect("never sends Claude Code's login to Anthropic to read resets", () =>
    Effect.gen(function* () {
      const { configDir } = yield* writeLogin;
      const credits = yield* ClaudeResetCredits.readClaudeResetCredits(configDir, "2.1.0").pipe(
        Effect.provideService(HttpClient.HttpClient, refuseRequests),
      );
      expect(credits).toBeUndefined();
    }),
  );

  it.effect("redeems nothing and sends nothing, and says so once for good", () =>
    Effect.gen(function* () {
      const login = yield* writeLogin;
      const result = yield* ClaudeResetCredits.consumeClaudeResetCredit({
        ...login,
        version: "2.1.0",
        grantId: "grant_a",
        requestId: "r-1",
      }).pipe(Effect.provideService(HttpClient.HttpClient, refuseRequests), Effect.result);
      expect(result).toMatchObject({ _tag: "Failure" });
      if (result._tag === "Failure") {
        expect(ClaudeResetCredits.isSettledClaudeResetCreditFailure(result.failure)).toBe(true);
      }
    }),
  );

  it.effect("still reads the account's organization", () =>
    Effect.gen(function* () {
      const { accountConfigPath } = yield* writeLogin;
      expect(yield* ClaudeResetCredits.readClaudeOrganizationId(accountConfigPath)).toBe("org-1");
    }),
  );
});
