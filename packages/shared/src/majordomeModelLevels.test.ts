import { ProviderDriverKind, ProviderInstanceId, type ServerProvider } from "@t3tools/contracts";
import { expect, it } from "vite-plus/test";

import hostedTable from "./majordome-model-levels.json" with { type: "json" };
import {
  BUNDLED_MODEL_LEVEL_TABLE,
  chatLevelChoices,
  defaultLevelModel,
  levelOfModel,
  modelLevelsForProvider,
  modelLevelsOnAccount,
  modelOnOtherAccount,
  newerModelLevelTable,
  resolveModelLevels,
  unplacedModels,
  type ModelLevelSettings,
} from "./majordomeModelLevels.ts";

function provider(
  driver: string,
  slugs: ReadonlyArray<string>,
  overrides: Partial<ServerProvider> = {},
): ServerProvider {
  return {
    instanceId: ProviderInstanceId.make(driver),
    driver: ProviderDriverKind.make(driver),
    enabled: true,
    installed: true,
    version: null,
    status: "ready",
    auth: { status: "authenticated" },
    checkedAt: "2026-11-25T11:00:00.000Z",
    models: slugs.map((slug, index) => ({
      slug,
      name: slug,
      isCustom: false,
      capabilities: null,
      ...(index === 0 ? { isDefault: true } : {}),
      ...(slug.endsWith("-old") ? { isLegacy: true } : {}),
    })),
    slashCommands: [],
    skills: [],
    ...overrides,
  };
}

const claude = provider("claudeAgent", [
  "claude-fable-5-2",
  "claude-opus-4-8-old",
  "claude-opus-5-5",
  "claude-sonnet-5-5",
  "claude-haiku-5-5",
]);
const codex = provider("codex", ["gpt-6-astra", "gpt-6.1-sol", "gpt-6-luna"]);

const mistral = (slugs: ReadonlyArray<string>) =>
  provider("acpRegistry", slugs, {
    instanceId: ProviderInstanceId.make("mistral"),
    registryAgentId: "mistral-vibe",
  });

it("gives Mistral its own three models, and its default where none is known", () => {
  expect(
    levels(
      mistral(["mistral-medium-3.5", "devstral-small-2", "mistral-small-4", "mistral-large-4"]),
    ),
  ).toEqual({
    quick: "mistral-small-4",
    everyday: "mistral-medium-3.5",
    powerful: "mistral-large-4",
  });
  expect(levels(mistral(["mistral-medium-3.5", "mistral-large-2512"]))).toEqual({
    quick: "mistral-medium-3.5",
    everyday: "mistral-medium-3.5",
    powerful: "mistral-large-2512",
  });
  expect(levels(mistral(["vibe-unknown-2", "vibe-unknown-1"]))).toEqual({
    quick: "vibe-unknown-2",
    everyday: "vibe-unknown-2",
    powerful: "vibe-unknown-2",
  });
  // Another ACP Registry agent keeps the families every account shares.
  expect(
    levels(
      provider("acpRegistry", ["mistral-large-4", "mistral-medium-3.5"], {
        registryAgentId: "other-agent",
      }),
    ),
  ).toEqual({ quick: "mistral-large-4", everyday: "mistral-large-4", powerful: "mistral-large-4" });
});

const untouched: ModelLevelSettings = {
  textGenerationModelSelection: {
    instanceId: ProviderInstanceId.make("codex"),
    model: "gpt-6-luna",
  },
  defaultModelSelection: null,
  powerfulModelSelection: null,
};

const levels = (target: ServerProvider) => ({
  quick: defaultLevelModel(target, "quick"),
  everyday: defaultLevelModel(target, "everyday"),
  powerful: defaultLevelModel(target, "powerful"),
});

it("gives each kind of AI account its own three models", () => {
  expect(levels(claude)).toEqual({
    quick: "claude-haiku-5-5",
    everyday: "claude-sonnet-5-5",
    powerful: "claude-opus-5-5",
  });
  expect(levels(codex)).toEqual({
    quick: "gpt-6-luna",
    everyday: "gpt-6.1-sol",
    powerful: "gpt-6-astra",
  });
  expect(
    levels(provider("antigravity", ["gemini-4-carbon", "gemini-4-argon", "gemini-3.8-flash"])),
  ).toEqual({ quick: "gemini-3.8-flash", everyday: "gemini-4-argon", powerful: "gemini-4-carbon" });
  // After Argon and 3.8 Flash are retired, what replaces them is used.
  expect(
    levels(
      provider("antigravity", [
        "antigravity-default",
        "gemini-4-neon",
        "gemini-4-carbon",
        "gemini-4-hydrogen",
        "gemini-3.7-flash",
      ]),
    ),
  ).toEqual({
    quick: "gemini-3.7-flash",
    everyday: "gemini-4-hydrogen",
    powerful: "gemini-4-carbon",
  });
  expect(
    levels(
      provider("kiro", [
        "default",
        "auto",
        "claude-opus-5.5",
        "claude-sonnet-5.5",
        "claude-haiku-5.5",
      ]),
    ),
  ).toEqual({ quick: "claude-haiku-5.5", everyday: "auto", powerful: "claude-opus-5.5" });
  expect(
    levels(
      provider("cursor", ["auto", "composer-2.5", "grok-4.7", "claude-opus-5.5", "gpt-6.2-sol"]),
    ),
  ).toEqual({ quick: "composer-2.5", everyday: "auto", powerful: "grok-4.7" });
  expect(levels(provider("grok", ["grok-build", "grok-4.7", "grok-4.5-fast"]))).toEqual({
    quick: "grok-4.5-fast",
    everyday: "grok-build",
    powerful: "grok-build",
  });
  // An account that resells other makers' models is read by family.
  expect(
    levels(
      provider("opencode", [
        "openai/gpt-5",
        "anthropic/claude-sonnet-5",
        "anthropic/claude-opus-5",
      ]),
    ),
  ).toEqual({
    quick: "openai/gpt-5",
    everyday: "anthropic/claude-sonnet-5",
    powerful: "anthropic/claude-opus-5",
  });
});

it("falls back to the account's own model when it has no such family", () => {
  expect(levels(provider("grok", ["grok-build"]))).toEqual({
    quick: "grok-build",
    everyday: "grok-build",
    powerful: "grok-build",
  });
  expect(defaultLevelModel(provider("pi", []), "everyday")).toBeNull();
});

it("leaves a model that cannot do small jobs out of Quick", () => {
  const target = provider("claudeAgent", ["claude-haiku-5-5", "claude-sonnet-5-5"]);
  const noSmallJobs = {
    ...target,
    models: target.models.map((model) =>
      model.slug === "claude-haiku-5-5" ? { ...model, supportsTextGeneration: false } : model,
    ),
  };
  expect(defaultLevelModel(noSmallJobs, "quick")).toBe("claude-sonnet-5-5");
});

it("uses the owner's choice for a level, on the account it names", () => {
  const settings: ModelLevelSettings = {
    ...untouched,
    powerfulModelSelection: { instanceId: claude.instanceId, model: "claude-fable-5-2" },
  };
  expect(modelLevelsForProvider(claude, settings).powerful).toBe("claude-fable-5-2");
  expect(modelLevelsForProvider(codex, settings).powerful).toBe("gpt-6-astra");
});

// regression: Mistral's Everyday was saved as Medium 3.5 before sign-in; a free plan offers GLM only.
it("moves a level whose model its account no longer offers to that account's own", () => {
  const before = mistral(["mistral-medium-3.5", "mistral-large-4", "mistral-small-4"]);
  const free = mistral(["zai-glm-5-3-flash-vibe-free"]);
  const settings: ModelLevelSettings = {
    ...untouched,
    defaultModelSelection: { instanceId: free.instanceId, model: "mistral-medium-3.5" },
  };
  expect(modelLevelsForProvider(before, settings).everyday).toBe("mistral-medium-3.5");
  expect(modelLevelsForProvider(free, settings).everyday).toBe("zai-glm-5-3-flash-vibe-free");
  expect(resolveModelLevels({ providers: [free], settings }).everyday).toEqual({
    instanceId: free.instanceId,
    model: "zai-glm-5-3-flash-vibe-free",
  });
  const chat = chatLevelChoices({
    account: free,
    settings,
    model: "zai-glm-5-3-flash-vibe-free",
  });
  expect(chat.current).toBe("everyday");
  // An account whose models are not read yet keeps the choice.
  expect(modelLevelsForProvider(mistral(["default"]), settings).everyday).toBe(
    "mistral-medium-3.5",
  );
});

it("resolves the server's levels on the account Everyday uses, else the first ready one", () => {
  const signedOut = { ...codex, status: "error" as const };
  expect(resolveModelLevels({ providers: [signedOut, claude], settings: untouched })).toEqual({
    quick: { instanceId: claude.instanceId, model: "claude-haiku-5-5" },
    everyday: { instanceId: claude.instanceId, model: "claude-sonnet-5-5" },
    powerful: { instanceId: claude.instanceId, model: "claude-opus-5-5" },
  });
  expect(
    resolveModelLevels({
      providers: [codex, claude],
      settings: {
        ...untouched,
        defaultModelSelection: { instanceId: claude.instanceId, model: "claude-opus-5-5" },
      },
    }),
  ).toEqual({
    quick: untouched.textGenerationModelSelection,
    everyday: { instanceId: claude.instanceId, model: "claude-opus-5-5" },
    powerful: { instanceId: claude.instanceId, model: "claude-opus-5-5" },
  });
  expect(resolveModelLevels({ providers: [signedOut], settings: untouched }).everyday).toBeNull();
  // A choice whose account is not ready stays while no other account is.
  const chosen = { instanceId: codex.instanceId, model: "gpt-6-astra" };
  expect(
    resolveModelLevels({
      providers: [signedOut],
      settings: { ...untouched, defaultModelSelection: chosen },
    }).everyday,
  ).toEqual(chosen);
});

it("names the level a chat is on", () => {
  const chat = modelLevelsForProvider(claude, untouched);
  expect(levelOfModel(chat, "claude-opus-5-5")).toBe("powerful");
  expect(levelOfModel(chat, "claude-fable-5-2")).toBeNull();
  expect(levelOfModel({ ...chat, powerful: chat.everyday }, chat.everyday)).toBe("everyday");
});

it("offers a chat the levels of its AI account, each model once", () => {
  const result = chatLevelChoices({
    account: claude,
    settings: untouched,
    model: "claude-opus-5-5",
  });
  expect(result.choices.map((choice) => [choice.level, choice.model])).toEqual([
    ["quick", "claude-haiku-5-5"],
    ["everyday", "claude-sonnet-5-5"],
    ["powerful", "claude-opus-5-5"],
  ]);
  expect(result.current).toBe("powerful");
  const grok = provider("grok", ["grok-build", "grok-other"]);
  const single = chatLevelChoices({ account: grok, settings: untouched, model: "grok-other" });
  expect(single.choices.map((choice) => choice.level)).toEqual(["everyday"]);
  expect(single.current).toBeNull();
  expect(single.currentName).toBe("grok-other");
});

it("ships the same table as the copy servers download", () => {
  expect(hostedTable).toEqual(BUNDLED_MODEL_LEVEL_TABLE);
});

it("uses a downloaded table only when it is newer, and for the levels it gives", () => {
  const renamed = {
    ...BUNDLED_MODEL_LEVEL_TABLE,
    updatedAt: "2099-01-01",
    drivers: {
      ...BUNDLED_MODEL_LEVEL_TABLE.drivers,
      claudeAgent: { quick: ["haiku"], everyday: ["opus"], powerful: ["fable"] },
    },
  };
  expect(newerModelLevelTable(BUNDLED_MODEL_LEVEL_TABLE, renamed)).toBe(renamed);
  expect(
    newerModelLevelTable(BUNDLED_MODEL_LEVEL_TABLE, { ...renamed, updatedAt: "2020-01-01" }),
  ).toBe(BUNDLED_MODEL_LEVEL_TABLE);
  expect(
    resolveModelLevels({ providers: [claude], settings: untouched, table: renamed }).powerful,
  ).toEqual({ instanceId: claude.instanceId, model: "claude-fable-5-2" });
});

it("reports a model the table places at no level, for the periodic check", () => {
  expect(
    unplacedModels(BUNDLED_MODEL_LEVEL_TABLE, "codex", [
      "gpt-6.2-sol",
      "gpt-daybreak-blue-latest",
      "gpt-7-nova",
    ]),
  ).toEqual(["gpt-7-nova"]);
});

it("moves every level to the AI account the owner picks for new chats", () => {
  const onClaude = {
    ...untouched,
    defaultModelSelection: { instanceId: claude.instanceId, model: "claude-opus-5-5" },
  };
  const settings = { ...onClaude, ...modelLevelsOnAccount(codex) };
  expect(resolveModelLevels({ providers: [claude, codex], settings })).toEqual({
    quick: { instanceId: codex.instanceId, model: "gpt-6-luna" },
    everyday: { instanceId: codex.instanceId, model: "gpt-6.1-sol" },
    powerful: { instanceId: codex.instanceId, model: "gpt-6-astra" },
  });
  // An account that lists no model leaves the small jobs where they were.
  expect(modelLevelsOnAccount(provider("codex", []))).toEqual({
    defaultModelSelection: null,
    powerfulModelSelection: null,
  });
});

it("keeps a chat's level when it moves to another AI account", () => {
  const move = (to: ServerProvider, from: ServerProvider | null, model: string) =>
    modelOnOtherAccount({
      to,
      from: from === null ? null : { account: from, model },
      settings: untouched,
    });
  expect(move(codex, claude, "claude-opus-5-5")).toBe("gpt-6-astra");
  expect(move(claude, codex, "gpt-6.1-sol")).toBe("claude-sonnet-5-5");
  // A model that is none of the three levels, or no model yet, lands on Everyday.
  expect(move(codex, claude, "claude-fable-5-2")).toBe("gpt-6.1-sol");
  expect(move(codex, null, "")).toBe("gpt-6.1-sol");
  expect(move(provider("muse", ["muse-1"]), claude, "claude-opus-5-5")).toBe("muse-1");
  expect(move(provider("muse", []), claude, "claude-opus-5-5")).toBeNull();
});
