import {
  type ProviderInstanceConfig,
  ProviderDriverKind,
  ProviderInstanceId,
  type ServerProvider,
} from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import {
  majordomeAiOfAccount,
  majordomeAisToSetUp,
  unlistedMajordomeAccounts,
} from "./aiAccounts.logic";

function provider(
  instanceId: string,
  driver: string,
  overrides: Partial<ServerProvider> = {},
): ServerProvider {
  return {
    instanceId: ProviderInstanceId.make(instanceId),
    driver: ProviderDriverKind.make(driver),
    enabled: false,
    installed: false,
    version: null,
    status: "disabled",
    auth: { status: "unknown" },
    checkedAt: "2026-11-29T00:00:00.000Z",
    models: [],
    slashCommands: [],
    skills: [],
    ...overrides,
  };
}

const claude = provider("claudeAgent", "claudeAgent", { enabled: true });
const chatGpt = provider("codex", "codex", { enabled: true });
const gemini = provider("antigravity", "antigravity");
const mistral = provider("mistral", "acpRegistry", { registryAgentId: "mistral-vibe" });
const otherAgent = provider("gooseAgent", "acpRegistry", { registryAgentId: "goose" });
const computer = [claude, chatGpt, gemini, mistral, otherAgent];

const instance = (driver: string, enabled?: boolean, config?: unknown): ProviderInstanceConfig => ({
  driver: ProviderDriverKind.make(driver),
  ...(enabled === undefined ? {} : { enabled }),
  ...(config === undefined ? {} : { config }),
});

const ids = (providers: ReadonlyArray<ServerProvider>) =>
  providers.map((entry) => entry.instanceId);
const names = (ais: ReadonlySet<{ readonly name: string }>) => [...ais].map((ai) => ai.name);

describe("unlistedMajordomeAccounts", () => {
  it("adds Gemini and Mistral while they were never set up, and no other agent", () => {
    const listed = [claude.instanceId, chatGpt.instanceId];
    expect(ids(unlistedMajordomeAccounts(listed, computer))).toEqual(["antigravity", "mistral"]);
  });

  it("adds nothing once each AI has its row", () => {
    const listed = ids(computer);
    expect(unlistedMajordomeAccounts(listed, computer)).toEqual([]);
  });

  it("does not take another agent saved under Mistral's id for Mistral", () => {
    const impostor = provider("mistral", "acpRegistry", { registryAgentId: "goose" });
    expect(unlistedMajordomeAccounts([], [impostor])).toEqual([]);
  });

  it("adds nothing for an AI the computer does not report", () => {
    expect(ids(unlistedMajordomeAccounts([claude.instanceId], [claude]))).toEqual([]);
  });
});

describe("majordomeAisToSetUp", () => {
  it("offers Set up for every AI with no account switched on", () => {
    const accounts = [
      { instance: instance("claudeAgent"), provider: claude },
      { instance: instance("codex", false), provider: chatGpt },
      { instance: instance("antigravity"), provider: gemini },
      { instance: instance("acpRegistry", false), provider: mistral },
    ];
    expect(names(majordomeAisToSetUp(accounts))).toEqual(["ChatGPT", "Gemini", "Mistral"]);
  });

  it("drops Set up once an account is on, and offers it again when it is turned off", () => {
    const on = [{ instance: instance("acpRegistry", true), provider: mistral }];
    expect(names(majordomeAisToSetUp(on))).not.toContain("Mistral");
    const off = [{ instance: instance("acpRegistry", false), provider: mistral }];
    expect(names(majordomeAisToSetUp(off))).toContain("Mistral");
  });

  it("counts an older setting that turns the account off in its config", () => {
    const accounts = [
      { instance: instance("antigravity", true, { enabled: false }), provider: gemini },
    ];
    expect(names(majordomeAisToSetUp(accounts))).toContain("Gemini");
  });

  it("keeps the switch for every account of an AI that has one on", () => {
    const second = provider("claudeWork", "claudeAgent");
    const accounts = [
      { instance: instance("claudeAgent", false), provider: claude },
      { instance: instance("claudeAgent", true), provider: second },
    ];
    expect(names(majordomeAisToSetUp(accounts))).not.toContain("Claude");
  });

  it("does not count another agent's account as Mistral's", () => {
    const accounts = [{ instance: instance("acpRegistry", true), provider: otherAgent }];
    expect(names(majordomeAisToSetUp(accounts))).toContain("Mistral");
  });
});

describe("majordomeAiOfAccount", () => {
  it("tells Mistral from what is saved while the computer has not reported it", () => {
    const saved = instance("acpRegistry", true, { agentId: "mistral-vibe" });
    expect(majordomeAiOfAccount(saved, undefined)?.name).toBe("Mistral");
    expect(majordomeAiOfAccount(instance("acpRegistry", true), undefined)).toBeUndefined();
  });
});
