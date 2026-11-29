import {
  DEFAULT_SERVER_SETTINGS,
  type ProviderInstanceConfig,
  ProviderDriverKind,
  ProviderInstanceId,
  type ServerSettings,
} from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import { withoutNewClaudeSignInTokens } from "./hostedClaudeToken.ts";

const claude = ProviderInstanceId.make("claudeAgent");
const token = { name: "CLAUDE_CODE_OAUTH_TOKEN", value: "sk-ant-oat01-example", sensitive: true };
const apiKey = { name: "ANTHROPIC_API_KEY", value: "sk-ant-api03-example", sensitive: true };

const withClaude = (instance: Omit<ProviderInstanceConfig, "driver">): ServerSettings => ({
  ...DEFAULT_SERVER_SETTINGS,
  providerInstances: {
    [claude]: { driver: ProviderDriverKind.make("claudeAgent"), ...instance },
  },
});

describe("withoutNewClaudeSignInTokens", () => {
  it("drops a token pasted on a hosted server and keeps the rest of the account", () => {
    const next = withoutNewClaudeSignInTokens(
      withClaude({}),
      withClaude({ environment: [token, apiKey] }),
    );
    expect(next.providerInstances[claude]?.environment).toEqual([apiKey]);

    const alone = withoutNewClaudeSignInTokens(
      withClaude({}),
      withClaude({ environment: [token] }),
    );
    expect(alone.providerInstances[claude]).toEqual({
      driver: ProviderDriverKind.make("claudeAgent"),
    });
  });

  it("keeps a token saved before, unchanged, and lets the owner remove it", () => {
    const saved = withClaude({ environment: [token] });
    const changed = withoutNewClaudeSignInTokens(
      saved,
      withClaude({ environment: [{ ...token, value: "sk-ant-oat01-other" }] }),
    );
    expect(changed.providerInstances[claude]?.environment).toEqual([token]);

    const removed = withoutNewClaudeSignInTokens(saved, withClaude({}));
    expect(removed.providerInstances[claude]?.environment).toBeUndefined();
  });

  it("leaves a variable of the same name on another AI alone", () => {
    const other = ProviderInstanceId.make("opencode");
    const settings: ServerSettings = {
      ...DEFAULT_SERVER_SETTINGS,
      providerInstances: {
        [other]: { driver: ProviderDriverKind.make("opencode"), environment: [token] },
      },
    };
    expect(withoutNewClaudeSignInTokens(DEFAULT_SERVER_SETTINGS, settings)).toEqual(settings);
  });
});
