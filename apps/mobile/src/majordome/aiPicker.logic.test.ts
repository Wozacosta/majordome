import { ProviderDriverKind, ProviderInstanceId, type ServerProvider } from "@t3tools/contracts";
import type { ModelLevelSettings } from "@t3tools/shared/majordomeModelLevels";
import { describe, expect, it } from "vite-plus/test";

import type { ModelOption, ProviderGroup } from "../lib/modelOptions";
import { aiPickerEntries, modelOnAi } from "./aiPicker.logic";

function provider(driver: string, slugs: ReadonlyArray<string>): ServerProvider {
  return {
    instanceId: ProviderInstanceId.make(driver),
    driver: ProviderDriverKind.make(driver),
    enabled: true,
    installed: true,
    version: null,
    status: "ready",
    auth: { status: "authenticated" },
    checkedAt: "2026-11-29T01:00:00.000Z",
    models: slugs.map((slug) => ({ slug, name: slug, isCustom: false, capabilities: null })),
    slashCommands: [],
    skills: [],
  };
}

function group(account: ServerProvider, hidden: ReadonlyArray<string> = []): ProviderGroup {
  return {
    providerKey: account.instanceId,
    providerLabel: account.driver,
    models: account.models.map((model): ModelOption => ({
      key: `${account.instanceId}:${model.slug}`,
      label: model.name,
      subtitle: "",
      providerKey: account.instanceId,
      providerLabel: account.driver,
      providerDriver: account.driver,
      isDefault: false,
      isLegacy: false,
      isHidden: hidden.includes(model.slug),
      capabilities: null,
      selection: { instanceId: account.instanceId, model: model.slug },
    })),
  };
}

const claude = provider("claudeAgent", [
  "claude-opus-5-5",
  "claude-sonnet-5-5",
  "claude-haiku-5-5",
]);
const chatGpt = provider("codex", ["gpt-6.2-sol", "gpt-6-astra", "gpt-6-luna"]);
const muse = provider("muse", ["muse-1"]);
const empty = provider("antigravity", []);
const providers = [claude, chatGpt, muse, empty];
const settings: ModelLevelSettings = {
  textGenerationModelSelection: { instanceId: ProviderInstanceId.make("none"), model: "x" },
  defaultModelSelection: null,
  powerfulModelSelection: null,
};
const entries = aiPickerEntries({ providers, groups: providers.map((entry) => group(entry)) });
const entry = (instanceId: string) => entries.find((item) => item.instanceId === instanceId)!;
const landsOn = (to: string, from: { account: ServerProvider; model: string } | null) =>
  modelOnAi({ to: entry(to), from, settings, table: undefined })?.selection.model;

describe("aiPickerEntries", () => {
  it("names each AI as Majordome does and leaves out one with no model", () => {
    expect(entries.map((item) => item.name)).toEqual(["Claude", "ChatGPT", "muse"]);
  });

  it("leaves out an AI whose models are all hidden", () => {
    const groups = [group(claude), group(muse, ["muse-1"])];
    expect(aiPickerEntries({ providers, groups }).map((item) => item.name)).toEqual(["Claude"]);
  });
});

describe("modelOnAi", () => {
  it("keeps the chat's level on the other AI", () => {
    expect(landsOn("codex", { account: claude, model: "claude-opus-5-5" })).toBe("gpt-6-astra");
    expect(landsOn("claudeAgent", { account: chatGpt, model: "gpt-6-luna" })).toBe(
      "claude-haiku-5-5",
    );
  });

  it("goes to Everyday from a model that is no level, or from nothing", () => {
    const fable = provider("claudeAgent", [
      "claude-opus-5-5",
      "claude-sonnet-5-5",
      "claude-haiku-5-5",
      "claude-fable-5-2",
    ]);
    expect(landsOn("codex", { account: fable, model: "claude-fable-5-2" })).toBe("gpt-6.2-sol");
    expect(landsOn("codex", null)).toBe("gpt-6.2-sol");
  });

  it("takes the only model of an AI that has one", () => {
    expect(landsOn("muse", { account: claude, model: "claude-opus-5-5" })).toBe("muse-1");
  });
});
